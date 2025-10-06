import { createClient } from '@supabase/supabase-js';

// Fix: Replaced environment variable access with hardcoded values to resolve TypeScript error.
// The original code was attempting to use import.meta.env which requires specific Vite type declarations that are missing.
const supabaseUrl = 'https://xelsknspmpajjodwmwob.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhlbHNrbnNwbXBhampvZHdtd29iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkzOTU1NTIsImV4cCI6MjA3NDk3MTU1Mn0.CXXFVeCUT5y3upbpyBJfx14M4jtbXpXPi0_TV5sWz8U';

// Diese URL und dieser Key sind öffentlich und sicher zu verwenden.
// Die Sicherheit wird durch die Row-Level-Security-Policies in Ihrer Supabase-Datenbank gewährleistet.
export const supabase = createClient(supabaseUrl, supabaseKey);
