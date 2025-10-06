import React, { useState, useEffect } from 'react';
import { Droppable, Draggable } from 'react-beautiful-dnd';
import { FormField, FormConfiguration, FieldType } from '../types';
import Button from './Button';
import { TrashIcon, GrabHandleIcon, ShortTextIcon, LongTextIcon, DropdownIcon, MailIcon, InfoIcon, DateIcon, CurrencyIcon, SignatureIcon, ImageIcon, CreditCardIcon, ShieldCheckIcon } from './icons';
import { supabase } from '../supabase/client';

interface EditableFieldProps {
  field: FormField;
  index: number;
  onUpdate: (id: string, newValues: Partial<FormField>) => void;
  onDelete: (id: string) => void;
}

const EditableField: React.FC<EditableFieldProps> = ({ field, index, onUpdate, onDelete }) => {
  return (
    <Draggable draggableId={field.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`p-4 mb-4 border rounded-lg bg-white transition-shadow ${snapshot.isDragging ? 'shadow-lg' : 'shadow-sm'}`}
        >
          <div className="flex items-start gap-4">
            <div {...provided.dragHandleProps} className="cursor-grab text-gray-400 hover:text-gray-600 pt-2">
              <GrabHandleIcon />
            </div>
            <div className="flex-grow space-y-2">
              { field.type === 'logo' ? (
                 <div>
                    <p className="w-full font-semibold text-gray-700">{field.label}</p>
                    <div className="flex items-center gap-2 mt-2">
                        <Button size="sm" variant={field.align === 'left' ? 'primary' : 'secondary'} onClick={() => onUpdate(field.id, { align: 'left' })}>Links</Button>
                        <Button size="sm" variant={field.align === 'center' ? 'primary' : 'secondary'} onClick={() => onUpdate(field.id, { align: 'center' })}>Mitte</Button>
                        <Button size="sm" variant={field.align === 'right' ? 'primary' : 'secondary'} onClick={() => onUpdate(field.id, { align: 'right' })}>Rechts</Button>
                    </div>
                 </div>
              ) : field.type === 'captcha' ? (
                <p className="w-full font-semibold text-gray-700 pt-1">{field.label}</p>
              ) : (
                <>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => onUpdate(field.id, { label: e.target.value })}
                    className="w-full font-semibold text-gray-700 border-b-2 border-transparent focus:border-brand-primary focus:outline-none"
                  />
                  {field.type !== 'info' && field.type !== 'signature' && (
                    <input
                      type="text"
                      value={field.placeholder}
                      onChange={(e) => onUpdate(field.id, { placeholder: e.target.value })}
                      placeholder="Platzhaltertext"
                      className="w-full text-sm text-gray-500 border-b border-transparent focus:border-gray-300 focus:outline-none"
                    />
                  )}
                  {field.type === 'info' && (
                    <textarea
                      value={field.content}
                      onChange={(e) => onUpdate(field.id, { content: e.target.value })}
                      placeholder="Informations-Text"
                      className="w-full text-sm text-gray-500 border rounded-md p-2 focus:border-brand-primary focus:outline-none"
                      rows={3}
                    />
                  )}
                  {field.type === 'dropdown' && (
                    <textarea
                      value={field.options?.join('\n')}
                      onChange={(e) => onUpdate(field.id, { options: e.target.value.split('\n') })}
                      placeholder="Optionen (eine pro Zeile)"
                      className="w-full text-sm text-gray-500 border rounded-md p-2 focus:border-brand-primary focus:outline-none"
                      rows={3}
                    />
                  )}
                  {field.type === 'signature' && (
                      <div className="flex items-center justify-end pt-2">
                        <label className="flex items-center gap-2 text-sm text-gray-500 cursor-not-allowed">
                          <input
                            type="checkbox"
                            checked={true}
                            disabled={true}
                            className="h-4 w-4 rounded border-gray-300 text-brand-primary focus:ring-brand-primary"
                          />
                          Pflichtfeld (automatisch)
                        </label>
                      </div>
                  )}
                  {field.type !== 'info' && field.type !== 'signature' && (
                    <div className="flex items-center justify-end pt-2">
                        <label htmlFor={`required-${field.id}`} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                          <input
                            type="checkbox"
                            id={`required-${field.id}`}
                            checked={field.required || false}
                            onChange={(e) => onUpdate(field.id, { required: e.target.checked })}
                            className="h-4 w-4 rounded border-gray-300 text-brand-primary focus:ring-brand-primary"
                          />
                          Pflichtfeld
                        </label>
                    </div>
                  )}
                </>
              )}
            </div>
            <Button variant="danger" size="sm" onClick={() => onDelete(field.id)} aria-label="Feld löschen">
                <TrashIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </Draggable>
  );
};


interface FormBuilderProps {
  form: FormConfiguration;
  onSave: (formId: string, updates: Partial<Omit<FormConfiguration, 'id' | 'project_id'>>) => Promise<void>;
  onGoBack: () => void;
}

const fieldTypes: { type: FieldType, label: string, icon: React.ReactNode }[] = [
    { type: 'logo', label: 'Logo', icon: <ImageIcon /> },
    { type: 'text', label: 'Kurztext', icon: <ShortTextIcon /> },
    { type: 'textarea', label: 'Langtext', icon: <LongTextIcon /> },
    { type: 'dropdown', label: 'Dropdown', icon: <DropdownIcon /> },
    { type: 'email', label: 'E-Mail', icon: <MailIcon /> },
    { type: 'date', label: 'Datum', icon: <DateIcon /> },
    { type: 'currency', label: 'Währung', icon: <CurrencyIcon /> },
    { type: 'iban', label: 'IBAN', icon: <CreditCardIcon /> },
    { type: 'info', label: 'Infoblock', icon: <InfoIcon /> },
    { type: 'signature', label: 'Signatur', icon: <SignatureIcon /> },
    { type: 'captcha', label: 'CAPTCHA', icon: <ShieldCheckIcon /> },
]

const FormBuilder: React.FC<FormBuilderProps> = ({ form, onSave, onGoBack }) => {
  const [localForm, setLocalForm] = useState<FormConfiguration>(form);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  useEffect(() => {
     setLocalForm(form);
  }, [form]);

  const updateLocalForm = (updates: Partial<FormConfiguration>) => {
    setLocalForm(prev => ({ ...prev, ...updates }));
    setIsDirty(true);
  }

  const addField = (type: FieldType) => {
     if (type === 'signature' && localForm.fields.some(f => f.type === 'signature')) {
        alert('Es kann nur ein Signaturfeld hinzugefügt werden.');
        return;
    }
     if (type === 'logo' && localForm.fields.some(f => f.type === 'logo')) {
        alert('Es kann nur ein Logofeld hinzugefügt werden.');
        return;
    }
     if (type === 'captcha' && localForm.fields.some(f => f.type === 'captcha')) {
        alert('Es kann nur ein CAPTCHA-Feld hinzugefügt werden.');
        return;
    }

    const getFieldLabel = (type: FieldType): string => {
        switch (type) {
            case 'signature': return 'Unterschrift';
            case 'logo': return 'Vereinslogo';
            case 'captcha': return 'Sicherheitsüberprüfung';
            case 'iban': return 'IBAN';
            default: return `Neues ${type}-Feld`;
        }
    }

    const newField: FormField = {
      id: `${type}-${Date.now()}`,
      type,
      label: getFieldLabel(type),
      placeholder: '',
      options: type === 'dropdown' ? ['Option 1', 'Option 2'] : [],
      content: type === 'info' ? 'Dies ist ein Infotext.' : '',
      required: type === 'signature' ? true : false,
      align: type === 'logo' ? 'center' : undefined,
    };
    
    const sigIndex = localForm.fields.findIndex(f => f.type === 'signature');
    let newFields;
    if (sigIndex !== -1) {
        newFields = [...localForm.fields];
        newFields.splice(sigIndex, 0, newField);
    } else {
        newFields = [...localForm.fields, newField];
    }
    updateLocalForm({ fields: newFields });
  };

  const updateField = (id: string, newValues: Partial<FormField>) => {
    const newFields = localForm.fields.map(field => (field.id === id ? { ...field, ...newValues } : field));
    updateLocalForm({ fields: newFields });
  };

  const deleteField = (id: string) => {
    const fieldToDelete = localForm.fields.find(f => f.id === id);
    if (fieldToDelete?.type === 'email' && localForm.fields.filter(f => f.type === 'email').length === 1) {
      alert('Das E-Mail-Feld ist obligatorisch für die Verifizierung und kann nicht gelöscht werden.');
      return;
    }

    const newFields = localForm.fields.filter(field => field.id !== id);
    updateLocalForm({ fields: newFields });
  };
  
  const updateBrandConfig = (newConfig: Partial<FormConfiguration['brandConfig']>) => {
      updateLocalForm({ brandConfig: {...localForm.brandConfig, ...newConfig }});
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setIsUploading(true);
      setUploadError(null);

      const fileName = `${form.id}-${Date.now()}-${file.name}`;
      
      try {
          const { error: uploadError } = await supabase.storage
            .from('logos')
            .upload(fileName, file);

          if (uploadError) {
              throw uploadError;
          }

          const { data } = supabase.storage.from('logos').getPublicUrl(fileName);
          updateBrandConfig({ logoUrl: data.publicUrl });

      } catch (error) {
          console.error('Upload failed:', error);
          setUploadError(error instanceof Error ? error.message : 'Ein unbekannter Fehler ist aufgetreten.');
      } finally {
          setIsUploading(false);
      }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(localForm.id, {
        name: localForm.name,
        fields: localForm.fields,
        brandConfig: localForm.brandConfig,
      });
      setIsDirty(false);
    } catch (error) {
      console.error("Ein Fehler ist im Speicherprozess aufgetreten:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
    <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
      <div className="flex items-center gap-4 flex-grow">
         <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Formular-Editor</h1>
          <input 
            type="text"
            value={localForm.name}
            onChange={(e) => updateLocalForm({ name: e.target.value })}
            className="text-lg text-gray-600 bg-transparent border-b-2 border-transparent focus:border-brand-primary focus:outline-none w-full"
            aria-label="Formularname"
          />
         </div>
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={onGoBack} variant="secondary">Zurück zum Projekt</Button>
        <Button onClick={handleSave} disabled={!isDirty || isSaving}>
          {isSaving ? 'Speichern...' : (isDirty ? 'Änderungen speichern*' : 'Gespeichert')}
        </Button>
      </div>
    </header>
    <main className="bg-white rounded-2xl shadow-xl p-6 md:p-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Formular-Felder</h2>
          <p className="text-gray-500 mb-6">Felder per Drag & Drop neu anordnen.</p>
          <Droppable droppableId="form-canvas">
            {(provided) => (
              <div {...provided.droppableProps} ref={provided.innerRef} className="p-4 bg-gray-50 rounded-lg min-h-[400px]">
                {localForm.fields.length > 0 ? (
                  localForm.fields.map((field, index) => (
                    <EditableField key={field.id} field={field} index={index} onUpdate={updateField} onDelete={deleteField} />
                  ))
                ) : (
                   <div className="flex items-center justify-center h-full border-2 border-dashed border-gray-300 rounded-lg">
                      <p className="text-gray-500">Fügen Sie Felder aus der Werkzeugpalette hinzu.</p>
                   </div>
                )}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </div>
        <aside>
          <div className="sticky top-8">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Werkzeuge</h3>
              <div className="grid grid-cols-2 gap-4 mb-8">
                 {fieldTypes.map(({type, label, icon}) => (
                      <button key={type} onClick={() => addField(type)} className="flex flex-col items-center justify-center gap-2 p-4 bg-white border rounded-lg shadow-sm hover:shadow-md hover:border-brand-primary transition-all text-center">
                          {icon}
                          <span className="text-sm font-medium text-gray-700">{label}</span>
                      </button>
                 ))}
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Branding</h3>
              <div className="space-y-4 bg-white p-4 rounded-lg shadow-sm border">
                   <div>
                      <label htmlFor="logoUrl" className="block text-sm font-medium text-gray-700 mb-1">Logo</label>
                      {localForm.brandConfig.logoUrl && (
                          <div className="mb-2 p-2 border rounded-md bg-gray-50">
                            <img src={localForm.brandConfig.logoUrl} alt="Aktuelles Logo" className="max-h-20 mx-auto"/>
                          </div>
                      )}
                      <input 
                          type="file" 
                          id="logoUrl"
                          accept="image/png, image/jpeg, image/svg+xml"
                          onChange={handleLogoUpload}
                          disabled={isUploading}
                          className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-secondary file:text-brand-primary hover:file:opacity-90"
                      />
                      {isUploading && <p className="text-sm text-gray-500 mt-1">Logo wird hochgeladen...</p>}
                      {uploadError && <p className="text-sm text-red-600 mt-1">{uploadError}</p>}
                   </div>
                   <div className="flex items-center gap-4">
                      <div className="flex-1">
                          <label htmlFor="primaryColor" className="block text-sm font-medium text-gray-700 mb-1">Primärfarbe</label>
                          <input 
                              type="color" 
                              id="primaryColor"
                              value={localForm.brandConfig.primaryColor}
                              onChange={(e) => updateBrandConfig({primaryColor: e.target.value})}
                              className="w-full h-10 p-1 border border-gray-300 rounded-md"
                          />
                      </div>
                      <div className="flex-1">
                          <label htmlFor="secondaryColor" className="block text-sm font-medium text-gray-700 mb-1">Sekundärfarbe</label>
                          <input 
                              type="color" 
                              id="secondaryColor"
                              value={localForm.brandConfig.secondaryColor}
                              onChange={(e) => updateBrandConfig({secondaryColor: e.target.value})}
                              className="w-full h-10 p-1 border border-gray-300 rounded-md"
                          />
                      </div>
                   </div>
                   <div>
                      <label htmlFor="adminEmail" className="block text-sm font-medium text-gray-700 mb-1">
                        Admin E-Mail für Benachrichtigungen
                      </label>
                      <input
                        type="email"
                        id="adminEmail"
                        placeholder="admin@beispiel.de"
                        value={localForm.brandConfig.adminEmail || ''}
                        onChange={(e) => updateBrandConfig({ adminEmail: e.target.value })}
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-primary focus:border-brand-primary"
                      />
                      <p className="text-xs text-gray-500 mt-1">Hierhin werden die PDF-Belege der Einreichungen gesendet.</p>
                   </div>
              </div>
          </div>
        </aside>
      </div>
    </main>
    </>
  );
};

export default FormBuilder;
