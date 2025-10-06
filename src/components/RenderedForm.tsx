import React, { useState, useRef } from 'react';
import { FormField, BrandConfig } from '../types';
import Button from './Button';
import SignaturePad, { SignaturePadRef } from './SignaturePad';
import SimpleCaptcha, { SimpleCaptchaRef } from './SimpleCaptcha';
import { supabase } from '../supabase/client';
import { jsPDF } from 'jspdf';

interface RenderedFormProps {
  formId: string;
  projectId: string;
  fields: FormField[];
  brandConfig: BrandConfig;
}

const isValidIban = (iban: string): boolean => {
    const ibanRegex = /^[A-Z]{2}[0-9]{2}[A-Z0-9]{1,30}$/;
    return ibanRegex.test(iban.replace(/\s/g, ''));
};

const generatePdfAsDataURL = async (fields: FormField[], data: Record<string, any>, brandConfig: BrandConfig): Promise<string> => {
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(18);
  doc.text('Beitrittserklärung', 105, y, { align: 'center' });
  y += 15;

  if (brandConfig.logoUrl) {
    try {
        const response = await fetch(brandConfig.logoUrl);
        const blob = await response.blob();
        const reader = new FileReader();
        const dataUrl = await new Promise<string>(resolve => {
            reader.onload = e => resolve(e.target?.result as string);
            reader.readAsDataURL(blob);
        });
        const imgProps = doc.getImageProperties(dataUrl);
        const aspectRatio = imgProps.width / imgProps.height;
        const imgWidth = 30;
        const imgHeight = imgWidth / aspectRatio;
        doc.addImage(dataUrl, 'PNG', 10, y, imgWidth, imgHeight);
        y += imgHeight + 10;
    } catch(e) {
        console.error("Could not load logo for PDF:", e);
    }
  }

  doc.setFontSize(12);

  fields.forEach(field => {
    if (field.type === 'logo' || field.type === 'captcha' || field.type === 'info') {
      return; // Skip these fields
    }

    if (y > 270) { // Add new page if content overflows
      doc.addPage();
      y = 20;
    }

    const value = data[field.id];
    if (value) {
      doc.setFont('helvetica', 'bold');
      doc.text(field.label, 10, y);
      y += 7;
      doc.setFont('helvetica', 'normal');

      if (field.type === 'signature') {
        try {
            doc.addImage(value, 'PNG', 10, y, 80, 40);
            y += 50;
        } catch(e) {
            doc.text('[Unterschrift konnte nicht geladen werden]', 10, y);
            y += 7;
        }
      } else {
        const splitText = doc.splitTextToSize(String(value), 180);
        doc.text(splitText, 10, y);
        y += (splitText.length * 5) + 5;
      }
    }
  });

  return doc.output('datauristring');
};


const RenderedForm: React.FC<RenderedFormProps> = ({ formId, projectId, fields, brandConfig }) => {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const signaturePadRef = useRef<SignaturePadRef>(null);
  const captchaRef = useRef<SimpleCaptchaRef>(null);
  const [captchaText, setCaptchaText] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');


  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    let isValid = true;
    
    // CAPTCHA Validation
    const hasCaptcha = fields.some(f => f.type === 'captcha');
    if (hasCaptcha) {
        if (!captchaInput) {
            newErrors['captcha'] = 'Bitte geben Sie den Text aus dem Bild ein.';
            isValid = false;
        } else if (captchaInput.toLowerCase() !== captchaText.toLowerCase()) {
            newErrors['captcha'] = 'Der eingegebene Text ist nicht korrekt.';
            isValid = false;
            captchaRef.current?.regenerate();
            setCaptchaInput('');
        }
    }

    fields.forEach(field => {
        if (field.type === 'signature') {
             if (signaturePadRef.current?.isEmpty()) {
                newErrors[field.id] = `${field.label} ist ein Pflichtfeld.`;
                isValid = false;
            }
        } else if (field.required && !formData[field.id]) {
            newErrors[field.id] = `${field.label} ist ein Pflichtfeld.`;
            isValid = false;
        } else if (field.type === 'iban' && formData[field.id] && !isValidIban(formData[field.id])) {
             newErrors[field.id] = `Bitte geben Sie eine gültige IBAN ein.`;
             isValid = false;
        }
    });
    setErrors(newErrors);
    return isValid;
  }

  const handleChange = (id: string, value: any) => {
    setFormData(prev => ({ ...prev, [id]: value }));
    if (errors[id]) {
        setErrors(prev => {
            const newErrors = {...prev};
            delete newErrors[id];
            return newErrors;
        });
    }
  };

  const handleIbanChange = (id: string, value: string) => {
      const onlyCharsAndDigits = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      const formatted = (onlyCharsAndDigits.match(/.{1,4}/g) || []).join(' ');
      handleChange(id, formatted);
  };

  const handleCurrencyBlur = (id: string, value: string) => {
    const num = parseFloat(value.replace(/[^0-9,.-]+/g, '').replace(',', '.'));
    if (!isNaN(num)) {
        const formatted = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(num);
        handleChange(id, formatted);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      alert('Bitte füllen Sie alle Pflichtfelder aus und korrigieren Sie die Fehler.');
      return;
    }

    setFormStatus('submitting');
    setErrorMessage('');

    let submissionIdToDelete: string | null = null;

    try {
      if (!brandConfig.adminEmail) {
          throw new Error("Das Formular ist nicht vollständig konfiguriert. Bitte kontaktieren Sie den Administrator und bitten Sie ihn, eine 'Admin E-Mail für Benachrichtigungen' im Formular-Editor festzulegen.");
      }
        
      const submissionData = { ...formData };

      const sigField = fields.find(f => f.type === 'signature');
      if (sigField) {
        const signatureDataUrl = signaturePadRef.current?.getSignatureDataURL();
        if (signatureDataUrl) {
          submissionData[sigField.id] = signatureDataUrl;
        }
      }

      const emailField = fields.find(f => f.type === 'email');
      if (!emailField || !submissionData[emailField.id]) {
        throw new Error("Das Formular ist nicht korrekt konfiguriert. Ein E-Mail-Feld wird benötigt.");
      }

      const pdfDataUrl = await generatePdfAsDataURL(fields, submissionData, brandConfig);

      const { data, error: insertError } = await supabase.from('submissions').insert({
        form_id: formId,
        project_id: projectId,
        data: submissionData,
        is_verified: false,
      }).select('id').single();

      if (insertError) throw insertError;
      if (!data?.id) throw new Error("Fehler beim Erstellen der Einreichung in der Datenbank.");
      
      submissionIdToDelete = data.id;

      const { error: functionError } = await supabase.functions.invoke('send-email', {
        body: { 
            submissionId: submissionIdToDelete, 
            emailFieldId: emailField.id,
            adminEmail: brandConfig.adminEmail,
            pdfDataUrl: pdfDataUrl
        }
      });

      if (functionError) {
        console.error("Error invoking send-email function:", functionError);
        let detailedError = (functionError.context as any)?.error?.message || functionError.message;
        throw new Error(detailedError);
      }

      setFormStatus('success');

    } catch (error) {
      console.error("Failed to submit form:", error);

      if (submissionIdToDelete) {
        await supabase.from('submissions').delete().eq('id', submissionIdToDelete);
        console.log(`Orphaned submission ${submissionIdToDelete} was deleted.`);
      }
      
      setFormStatus('error');
      
      let displayMessage = (error as any)?.message || "Ein unbekannter Fehler ist aufgetreten.";

      if (displayMessage.includes("Could not find the") && displayMessage.includes("column of 'submissions'")) {
          displayMessage = "Fehler in der Datenbankkonfiguration: Die Datenbanktabelle 'submissions' wurde nicht für die E-Mail-Verifizierung aktualisiert.\n\n" +
                           "Bitte führen Sie das SQL-Skript aus den Kommentaren der Datei `types.ts` in Ihrem Supabase SQL Editor aus, um die fehlenden Spalten (`is_verified`, etc.) hinzuzufügen.";
      }

      setErrorMessage(displayMessage);
    }
  };
  
  const renderField = (field: FormField) => {
    const isError = !!errors[field.id];
    const commonProps = {
      id: field.id,
      name: field.id,
      required: field.required,
      className: `w-full p-3 border rounded-lg focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition ${isError ? 'border-red-500 ring-red-500' : 'border-gray-300'}`,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange(field.id, e.target.value),
      disabled: formStatus === 'submitting',
    };

    const label = (
      <label htmlFor={field.id} className="block text-sm font-medium text-gray-700 mb-2">
        {field.label} {field.required && <span className="text-red-500">*</span>}
      </label>
    );

    const errorMsg = isError && <p className="text-red-500 text-xs mt-1">{errors[field.id]}</p>;
    
    const alignClasses = {
        left: 'justify-start',
        center: 'justify-center',
        right: 'justify-end'
    };

    switch (field.type) {
      case 'logo':
        if (!brandConfig.logoUrl) return null;
        return (
            <div className={`flex ${alignClasses[field.align || 'center']}`}>
                <img src={brandConfig.logoUrl} alt="Logo" className="max-h-24" />
            </div>
        );
      case 'info':
        return <p className="text-gray-600 bg-gray-100 p-4 rounded-lg">{field.content}</p>;
      case 'text':
      case 'email':
        return (
          <div>
            {label}
            <input type={field.type === 'email' ? 'email' : 'text'} {...commonProps} placeholder={field.placeholder} />
            {errorMsg}
          </div>
        );
      case 'date':
         return (
          <div>
            {label}
            <input type="date" {...commonProps} placeholder={field.placeholder} />
            {errorMsg}
          </div>
        );
       case 'currency':
         return (
          <div>
            {label}
            <input 
              type="text" 
              {...commonProps} 
              placeholder={field.placeholder || 'z.B. 50,00 €'}
              onBlur={(e) => handleCurrencyBlur(field.id, e.target.value)}
              value={formData[field.id] || ''}
            />
            {errorMsg}
          </div>
        );
       case 'iban':
         return (
          <div>
            {label}
            <input 
              type="text" 
              {...commonProps} 
              placeholder={field.placeholder || 'DE00 0000 0000 0000 0000 00'}
              value={formData[field.id] || ''}
              onChange={(e) => handleIbanChange(field.id, e.target.value)}
            />
            {errorMsg}
          </div>
        );
      case 'textarea':
        return (
          <div>
            {label}
            <textarea {...commonProps} placeholder={field.placeholder} rows={4}></textarea>
            {errorMsg}
          </div>
        );
      case 'dropdown':
        return (
          <div>
            {label}
            <select {...commonProps}>
              <option value="">{field.placeholder || 'Bitte auswählen...'}</option>
              {field.options?.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            {errorMsg}
          </div>
        );
      case 'signature':
        return (
            <div>
                {label}
                <SignaturePad ref={signaturePadRef} />
                <Button 
                    type="button" 
                    variant="secondary" 
                    size="sm" 
                    onClick={() => signaturePadRef.current?.clear()} 
                    className="mt-2"
                    disabled={formStatus === 'submitting'}
                >
                    Unterschrift löschen
                </Button>
                {errorMsg}
            </div>
        );
      case 'captcha':
        const isCaptchaError = !!errors['captcha'];
        return (
            <div>
                {label}
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-gray-100 p-4 rounded-lg">
                    <SimpleCaptcha ref={captchaRef} onGenerated={setCaptchaText} />
                    <input 
                        type="text"
                        id="captcha-input"
                        value={captchaInput}
                        onChange={(e) => {
                            setCaptchaInput(e.target.value);
                            if (errors['captcha']) {
                                const newErrors = {...errors};
                                delete newErrors['captcha'];
                                setErrors(newErrors);
                            }
                        }}
                        placeholder="Text eingeben"
                        aria-label="CAPTCHA-Eingabe"
                        className={`w-full sm:w-auto flex-grow p-3 border rounded-lg focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition ${isCaptchaError ? 'border-red-500 ring-red-500' : 'border-gray-300'}`}
                        disabled={formStatus === 'submitting'}
                    />
                </div>
                 {isCaptchaError && <p className="text-red-500 text-xs mt-1">{errors['captcha']}</p>}
            </div>
        )
      default:
        return null;
    }
  };

  if (formStatus === 'success') {
    return (
        <div className="text-center p-8 bg-green-50 rounded-lg">
            <h3 className="text-2xl font-bold text-green-800">Fast geschafft!</h3>
            <p className="text-green-700 mt-2">Wir haben Ihnen eine E-Mail zur Bestätigung gesendet. Bitte klicken Sie auf den Link in der E-Mail, um Ihre Einreichung abzuschließen.</p>
        </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {fields.map(field => (
                <div key={field.id}>
                    {renderField(field)}
                </div>
            ))}
            <div className="text-center pt-4">
                {formStatus === 'error' && (
                    <div className="text-red-700 bg-red-100 border border-red-200 rounded-lg p-4 mb-4 text-left text-sm">
                        <p className="font-bold">Fehler beim Senden des Antrags</p>
                        <p className="mt-2 whitespace-pre-wrap">{errorMessage}</p>
                    </div>
                )}
                <Button type="submit" size="md" disabled={formStatus === 'submitting'}>
                    {formStatus === 'submitting' ? 'Antrag wird gesendet...' : 'Beitrittsantrag absenden'}
                </Button>
            </div>
        </form>
    </div>
  );
};

export default RenderedForm;
