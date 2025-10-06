export type FieldType = 'text' | 'textarea' | 'dropdown' | 'email' | 'info' | 'date' | 'currency' | 'signature' | 'logo' | 'captcha' | 'iban';

export type View = 'dashboard' | 'project' | 'builder' | 'form';

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  options?: string[];
  content?: string;
  required?: boolean;
  align?: 'left' | 'center' | 'right';
}

export interface BrandConfig {
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  adminEmail?: string;
}

export interface FormConfiguration {
  id: string;
  name: string;
  fields: FormField[];
  brandConfig: BrandConfig;
  user_id?: string;
  project_id: string;
}

export interface Project {
    id: string;
    name: string;
    user_id: string;
    created_at: string;
}

export interface Submission {
    id: string;
    form_id: string;
    project_id: string;
    created_at: string;
    data: Record<string, any>;

    // --- NEUE FELDER FÜR E-MAIL-VERIFIZIERUNG ---
    // Führen Sie bitte den folgenden SQL-Befehl in Ihrem Supabase SQL Editor aus,
    // um die 'submissions' Tabelle zu aktualisieren:
    //
    // ALTER TABLE public.submissions
    // ADD COLUMN is_verified BOOLEAN NOT NULL DEFAULT false,
    // ADD COLUMN verified_at TIMESTAMPTZ,
    // ADD COLUMN verification_token UUID DEFAULT gen_random_uuid();
    //
    // CREATE INDEX IF NOT EXISTS submissions_verification_token_idx ON public.submissions(verification_token);
    // --------------------------------------------------

    is_verified: boolean;
    verified_at?: string | null;
    verification_token?: string | null;
}
