import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.44.4';

// Fix for TypeScript error: Property 'env' does not exist on type 'typeof Deno'.
// This declaration provides the necessary type information for Deno's environment variables.
declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
};

// Diese Funktion wird über den Link in der Bestätigungs-E-Mail aufgerufen.
serve(async (req) => {
  try {
    // Initialisieren Sie den Supabase-Client mit dem Service Role Key,
    // um die Berechtigung zum Aktualisieren der Tabelle zu haben.
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const url = new URL(req.url);
    const token = url.searchParams.get('token');

    if (!token) {
      throw new Error('Verifizierungs-Token fehlt.');
    }

    const { data, error } = await supabaseClient
      .from('submissions')
      .update({
        is_verified: true,
        verified_at: new Date().toISOString(),
        verification_token: null, // Token nach Gebrauch ungültig machen
      })
      .eq('verification_token', token)
      .select()
      .single();

    if (error || !data) {
        console.error('Verification error:', error);
        throw new Error('Ungültiges oder bereits verwendetes Verifizierungs-Token.');
    }
    
    // Gibt eine einfache Erfolgsseite zurück
    const html = `
      <!DOCTYPE html>
      <html lang="de">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verifizierung erfolgreich</title>
          <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background-color: #f2f2f7; color: #1c1c1e; }
              .container { text-align: center; background: white; padding: 40px 50px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
              h1 { color: #34c759; }
              p { color: #3c3c43; }
          </style>
      </head>
      <body>
          <div class="container">
              <h1>✅ Verifizierung erfolgreich!</h1>
              <p>Ihre Einreichung wurde bestätigt. Sie können dieses Fenster nun schließen.</p>
          </div>
      </body>
      </html>
    `;

    return new Response(html, {
      headers: { 'Content-Type': 'text/html' },
      status: 200,
    });

  } catch (error) {
     const errorHtml = `
      <!DOCTYPE html>
      <html lang="de">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verifizierung fehlgeschlagen</title>
          <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background-color: #f2f2f7; color: #1c1c1e;}
              .container { text-align: center; background: white; padding: 40px 50px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
              h1 { color: #ff3b30; }
              p { color: #3c3c43; }
          </style>
      </head>
      <body>
          <div class="container">
              <h1>❌ Verifizierung fehlgeschlagen</h1>
              <p>${error.message}</p>
              <p>Bitte versuchen Sie es erneut oder kontaktieren Sie den Support.</p>
          </div>
      </body>
      </html>
    `;
    return new Response(errorHtml, {
      headers: { 'Content-Type': 'text/html' },
      status: 400,
    });
  }
});