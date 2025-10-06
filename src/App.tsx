import React, { useState, useEffect } from 'react';
import { DragDropContext, DropResult } from 'react-beautiful-dnd';
import { FormField, Project, FormConfiguration, Submission, View } from './types';
import FormBuilder from './components/FormBuilder';
import RenderedForm from './components/RenderedForm';
import Dashboard from './components/Dashboard';
import Button from './components/Button';
import CreateProjectModal from './components/CreateProjectModal';
import CreateFormModal from './components/CreateFormModal';
import ProjectDetail from './components/ProjectDetail';
import { supabase } from './supabase/client';
import Auth from './components/Auth';
import type { Session } from '@supabase/supabase-js';

const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [forms, setForms] = useState<FormConfiguration[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const [isCreateFormModalOpen, setIsCreateFormModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProjects = async () => {
    if (!session) {
      setProjects([]);
      return;
    }
    setIsLoading(true);
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error("Could not load projects:", error);
    } else {
      setProjects(data || []);
    }
    setCurrentView('dashboard');
    setIsLoading(false);
  };

  useEffect(() => {
    loadProjects();
  }, [session]);

  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const selectedForm = forms.find(f => f.id === selectedFormId);
  
  useEffect(() => {
    if (selectedForm?.brandConfig) {
      document.documentElement.style.setProperty('--brand-primary', selectedForm.brandConfig.primaryColor);
      document.documentElement.style.setProperty('--brand-secondary', selectedForm.brandConfig.secondaryColor);
    } else {
      document.documentElement.style.setProperty('--brand-primary', '#4f46e5');
      document.documentElement.style.setProperty('--brand-secondary', '#f3f4f6');
    }
  }, [selectedForm]);

  const handleCreateProject = async (name: string) => {
    if (!session?.user) return;
    const { data, error } = await supabase.from('projects').insert({ name, user_id: session.user.id }).select().single();
    if (error) {
      console.error("Error creating project:", error);
    } else {
      setProjects([data, ...projects]);
      handleSelectProject(data.id);
    }
    setIsCreateProjectModalOpen(false);
  };
  
  const handleDeleteProject = async (projectId: string) => {
    if (window.confirm("Sind Sie sicher, dass Sie dieses Projekt und alle zugehörigen Formulare und Einreichungen endgültig löschen möchten?")) {
        const { error } = await supabase.from('projects').delete().eq('id', projectId);
        if (error) {
            alert("Fehler: Das Projekt konnte nicht gelöscht werden.");
        } else {
            setProjects(projects.filter(p => p.id !== projectId));
        }
    }
  };

  const handleSelectProject = async (projectId: string) => {
      setSelectedProjectId(projectId);
      setIsLoading(true);
      
      const { data: formsData, error: formsError } = await supabase.from('forms').select('*').eq('project_id', projectId);
      if (formsError) console.error("Error loading forms:", formsError); else setForms(formsData || []);
      
      const { data: submissionsData, error: submissionsError } = await supabase.from('submissions').select('*').eq('project_id', projectId);
      if (submissionsError) console.error("Error loading submissions:", submissionsError); else setSubmissions(submissionsData || []);
      
      setCurrentView('project');
      setIsLoading(false);
  };

  const handleCreateForm = async (name: string) => {
    if (!session?.user || !selectedProjectId) return;

    const newFormPartial = {
      name,
      user_id: session.user.id,
      project_id: selectedProjectId,
      fields: [
         { id: 'logo-1', type: 'logo', label: 'Vereinslogo', align: 'center' },
         { id: 'info-1', type: 'info', label: 'Willkommensnachricht', content: 'Herzlich willkommen! Bitte füllen Sie das folgende Formular aus.' },
         { id: 'name-1', type: 'text', label: 'Vor- und Nachname', placeholder: 'Max Mustermann', required: true },
         { id: 'email-1', type: 'email', label: 'E-Mail-Adresse', placeholder: 'ihre.email@beispiel.de', required: true },
      ],
      brandConfig: {
        logoUrl: undefined,
        primaryColor: '#4f46e5',
        secondaryColor: '#eef2ff',
        adminEmail: ''
      }
    };

    const { data, error } = await supabase.from('forms').insert(newFormPartial).select().single();

    if (error) {
      alert("Fehler: Das Formular konnte nicht erstellt werden.");
    } else {
      setForms([data, ...forms]);
      setSelectedFormId(data.id);
      setCurrentView('builder');
    }
    setIsCreateFormModalOpen(false);
  };
  
  const handleUpdateForm = async (formId: string, updates: Partial<Omit<FormConfiguration, 'id'>>) => {
    const { data, error } = await supabase.from('forms').update(updates).eq('id', formId).select().single();
    if (error) {
      alert(`Fehler: Das Formular konnte nicht gespeichert werden.\n\nDetails: ${error.message}`);
      throw new Error(error.message);
    }
    setForms(forms.map(form => (form.id === formId ? data : form)));
  };
  
  const handleDeleteForm = async (formId: string) => {
    if (window.confirm("Sind Sie sich sicher, dass Sie dieses Formular endgültig löschen möchten?")) {
      const { error } = await supabase.from('forms').delete().eq('id', formId);
      if (error) {
        alert("Fehler: Das Formular konnte nicht gelöscht werden.");
      } else {
        setForms(forms.filter(form => form.id !== formId));
      }
    }
  };

  const goToDashboard = () => {
    setSelectedProjectId(null);
    setSelectedFormId(null);
    setCurrentView('dashboard');
    loadProjects();
  }
  
  const goToProject = () => {
      setSelectedFormId(null);
      setCurrentView('project');
  }
  
  const handleLogout = async () => {
      await supabase.auth.signOut();
  }

  const onDragEnd = (result: DropResult) => {
    if (!selectedForm) return;
    const { source, destination } = result;
    if (!destination) return;

    const sigIndex = selectedForm.fields.findIndex(f => f.type === 'signature');
    if (sigIndex !== -1 && (source.index === sigIndex || destination.index > sigIndex)) return;

    const reorderedFields = Array.from(selectedForm.fields);
    const [moved] = reorderedFields.splice(source.index, 1);
    reorderedFields.splice(destination.index, 0, moved);
    
    setForms(forms.map(f => f.id === selectedForm.id ? { ...f, fields: reorderedFields } : f));
  };
  
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-brand-primary"></div>
        </div>
      );
    }
    
    if (!session) return <Auth />;

    switch (currentView) {
      case 'builder':
        if (selectedForm) {
          return (
            <FormBuilder
              key={selectedForm.id}
              form={selectedForm}
              onSave={handleUpdateForm}
              onGoBack={goToProject}
            />
          );
        }
        break;

      case 'form':
        if (selectedForm && selectedProjectId) {
          return (
            <div>
              <header className="mb-8">
                <Button onClick={goToProject}>&larr; Zurück zum Projekt</Button>
              </header>
              <main className="bg-white rounded-2xl shadow-xl p-6 md:p-10">
                <RenderedForm 
                  formId={selectedForm.id} 
                  projectId={selectedProjectId}
                  fields={selectedForm.fields} 
                  brandConfig={selectedForm.brandConfig} 
                />
              </main>
            </div>
          );
        }
        break;

      case 'project':
        if (selectedProject) {
          return (
            <ProjectDetail 
              project={selectedProject}
              forms={forms}
              submissions={submissions}
              onGoBack={goToDashboard}
              onCreateForm={() => setIsCreateFormModalOpen(true)}
              onEditForm={(id) => { setSelectedFormId(id); setCurrentView('builder'); }}
              onPreviewForm={(id) => { setSelectedFormId(id); setCurrentView('form'); }}
              onDeleteForm={handleDeleteForm}
            />
          );
        }
        break;
      
      case 'dashboard':
      default:
        return (
          <Dashboard 
            projects={projects}
            userEmail={session.user.email || ''}
            onCreate={() => setIsCreateProjectModalOpen(true)}
            onSelect={handleSelectProject}
            onDelete={handleDeleteProject}
            onLogout={handleLogout}
          />
        );
    }
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="min-h-screen p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          {renderContent()}
        </div>
      </div>
       <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onCreate={handleCreateProject}
        defaultName={`Neues Projekt ${projects.length + 1}`}
      />
       <CreateFormModal
        isOpen={isCreateFormModalOpen}
        onClose={() => setIsCreateFormModalOpen(false)}
        onCreate={handleCreateForm}
        defaultName={`Neues Formular ${forms.length + 1}`}
      />
    </DragDropContext>
  );
};

export default App;
