import React from 'react';
import { Project } from '../types';
import Button from './Button';
import { TrashIcon } from './icons';

interface DashboardProps {
  projects: Project[];
  userEmail: string;
  onCreate: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ projects, userEmail, onCreate, onSelect, onDelete, onLogout }) => {
  return (
    <div>
      <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Projekt-Verwaltung</h1>
          <p className="text-gray-500">Angemeldet als: {userEmail}</p>
        </div>
        <div className="flex items-center gap-2">
            <Button onClick={onLogout} variant="secondary">Abmelden</Button>
            <Button onClick={onCreate} size="md">
              Neues Projekt erstellen
            </Button>
        </div>
      </header>
      
      <main>
        {projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map(project => (
              <div key={project.id} className="group bg-white rounded-xl shadow-sm hover:shadow-lg border border-gray-200 flex flex-col transition-shadow duration-300 cursor-pointer" onClick={() => onSelect(project.id)}>
                <div className="p-6 flex-grow">
                  <h2 className="text-xl font-bold text-gray-800 break-words">{project.name}</h2>
                  <p className="text-sm text-gray-500 mt-2">Erstellt am: {new Date(project.created_at).toLocaleDateString()}</p>
                </div>
                <div className="border-t border-gray-100 bg-gray-50 p-4 flex items-center justify-between gap-2 rounded-b-xl">
                    <span className="text-sm font-semibold text-brand-primary">Projekt öffnen &rarr;</span>
                    <Button 
                        onClick={(e) => { e.stopPropagation(); onDelete(project.id); }} 
                        variant="secondary" 
                        size="sm" 
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:bg-red-100" 
                        aria-label="Löschen"
                    >
                        <TrashIcon className="w-4 h-4" />
                    </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 px-6 bg-white rounded-2xl shadow-xl">
            <h2 className="text-2xl font-semibold text-gray-700">Noch keine Projekte erstellt</h2>
            <p className="text-gray-500 mt-2 mb-6">Klicken Sie auf "Neues Projekt erstellen", um zu beginnen.</p>
            <Button onClick={onCreate} size="md">
              Erstes Projekt erstellen
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
