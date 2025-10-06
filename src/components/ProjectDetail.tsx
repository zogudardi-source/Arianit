import React, { useState } from 'react';
import { Project, FormConfiguration, Submission, FormField } from '../types';
import Button from './Button';
import { TrashIcon } from './icons';

interface ProjectDetailProps {
  project: Project;
  forms: FormConfiguration[];
  submissions: Submission[];
  onGoBack: () => void;
  onCreateForm: () => void;
  onEditForm: (id: string) => void;
  onPreviewForm: (id: string) => void;
  onDeleteForm: (id: string) => void;
}

const SubmissionsTable: React.FC<{ form: FormConfiguration; submissions: Submission[] }> = ({ form, submissions }) => {
  if (submissions.length === 0) {
    return <p className="text-sm text-gray-500 px-6 py-4">Für dieses Formular gibt es noch keine Einreichungen.</p>;
  }

  const relevantFields = form.fields.filter(f => f.type !== 'info' && f.type !== 'logo' && f.type !== 'captcha');

  const renderValue = (field: FormField, value: any) => {
    if (!value) return <span className="text-gray-400">N/A</span>;
    if (field.type === 'signature') {
      return <img src={value} alt="Unterschrift" className="h-8 border rounded bg-white"/>;
    }
    return String(value);
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            {relevantFields.map(field => (
              <th key={field.id} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {field.label}
              </th>
            ))}
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Eingereicht am
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Verifiziert am
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {submissions.map(submission => (
            <tr key={submission.id}>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  {submission.is_verified 
                    ? <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Verifiziert</span>
                    : <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">Wartet</span>
                  }
              </td>
              {relevantFields.map(field => (
                <td key={field.id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                   {renderValue(field, submission.data[field.id])}
                </td>
              ))}
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {new Date(submission.created_at).toLocaleString('de-DE')}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {submission.verified_at ? new Date(submission.verified_at).toLocaleString('de-DE') : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const SubmissionsModal: React.FC<{form: FormConfiguration, submissions: Submission[], onClose: () => void}> = ({ form, submissions, onClose }) => {
    return (
        <div 
          className="fixed inset-0 bg-gray-800 bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={onClose}
        >
          <div 
            className="bg-white rounded-xl shadow-2xl w-full max-w-6xl m-4 transform transition-all flex flex-col max-h-[90vh]"
            onClick={e => e.stopPropagation()}
          >
            <header className="p-4 sm:p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-800">Einreichungen für: {form.name}</h2>
                <Button onClick={onClose} variant="secondary" size="sm">&times; Schließen</Button>
            </header>
            <main className="p-0 sm:p-0 overflow-y-auto">
                <SubmissionsTable form={form} submissions={submissions} />
            </main>
          </div>
        </div>
    );
};


const ProjectDetail: React.FC<ProjectDetailProps> = ({ project, forms, submissions, onGoBack, onCreateForm, onEditForm, onPreviewForm, onDeleteForm }) => {
  const [viewingSubmissionsFor, setViewingSubmissionsFor] = useState<FormConfiguration | null>(null);

  return (
    <div>
      <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <Button onClick={onGoBack} variant="secondary" size="sm" className="mb-2">&larr; Zurück zur Projektübersicht</Button>
          <h1 className="text-3xl font-bold text-gray-800">{project.name}</h1>
        </div>
        <Button onClick={onCreateForm}>
          Neues Formular erstellen
        </Button>
      </header>
      
      <main className="space-y-6">
        {forms.length > 0 ? (
          forms.map(form => {
            const formSubmissions = submissions.filter(s => s.form_id === form.id);
            return (
              <div key={form.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-bold text-gray-800">{form.name}</h2>
                            <button onClick={() => setViewingSubmissionsFor(form)} className="text-sm text-brand-primary hover:underline">
                                {formSubmissions.length} Einreichung(en)
                            </button>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <Button onClick={() => onPreviewForm(form.id)} variant="secondary" size="sm">Vorschau</Button>
                            <Button onClick={() => onEditForm(form.id)} variant="primary" size="sm">Bearbeiten</Button>
                            <Button onClick={() => onDeleteForm(form.id)} variant="danger" size="sm" aria-label="Löschen">
                                <TrashIcon className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </div>
              </div>
            )
          })
        ) : (
          <div className="text-center py-20 px-6 bg-white rounded-2xl shadow-xl">
            <h2 className="text-2xl font-semibold text-gray-700">Noch keine Formulare in diesem Projekt</h2>
            <p className="text-gray-500 mt-2 mb-6">Erstellen Sie das erste Formular für dieses Projekt.</p>
            <Button onClick={onCreateForm} size="md">
              Erstes Formular erstellen
            </Button>
          </div>
        )}
      </main>
      
      {viewingSubmissionsFor && (
          <SubmissionsModal 
              form={viewingSubmissionsFor} 
              submissions={submissions.filter(s => s.form_id === viewingSubmissionsFor.id)}
              onClose={() => setViewingSubmissionsFor(null)}
          />
      )}

    </div>
  );
};

export default ProjectDetail;
