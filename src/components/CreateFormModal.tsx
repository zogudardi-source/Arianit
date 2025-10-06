import React, { useState, useEffect, useRef } from 'react';
import Button from './Button';

interface CreateFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string) => void;
  defaultName: string;
}

const CreateFormModal: React.FC<CreateFormModalProps> = ({ isOpen, onClose, onCreate, defaultName }) => {
  const [name, setName] = useState(defaultName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName(defaultName);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, defaultName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onCreate(name.trim());
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div 
      className="fixed inset-0 bg-gray-800 bg-opacity-75 flex items-center justify-center z-50"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div 
        className="bg-white rounded-xl shadow-2xl p-6 md:p-8 w-full max-w-md m-4"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Neues Formular erstellen</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label htmlFor="formName" className="block text-sm font-medium text-gray-700 mb-2">
              Name des Formulars
            </label>
            <input
              ref={inputRef}
              type="text"
              id="formName"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-primary focus:border-brand-primary"
              required
            />
          </div>
          <div className="flex justify-end gap-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              Abbrechen
            </Button>
            <Button type="submit" variant="primary" disabled={!name.trim()}>
              Erstellen & Bearbeiten
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateFormModal;
