import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.44.4';

// Fix for TypeScript error: Property 'env' does not exist on type 'typeof Deno'.
// This declaration provides the necessary type information for Deno's environment variables.
declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
};

// WICHTIG: Setzen Sie RESEND_API_KEY und FROM_EMAIL als Umgebungsvariablen in Ihrem Supabase-Projekt.
// Gehen Sie zu Projekteinstellungen > Functions > send-email > Umgebungsvariablen
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
// z.B. 'verein@ihredomain.de'
const FROM_EMAIL = Deno.env.get('FROM_EMAIL');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Verbesserte Protokollierung zur Fehlerdiagnose
    let payload: any;
    try {
        const bodyText = await req.text();
        console.log('Empfangener Roh-Body:', bodyText);
        if (!bodyText) {
            throw new Error("Der Anfrage-Body ist leer.");
        }
        payload = JSON.parse(bodyText);
        console.log('Geparster Body:', payload);
    } catch (e) {
        console.error("Fehler beim Parsen des Anfrage-Body:", e.message);
        throw new Error(`Ungültiger Anfrage-Body. Konnte JSON nicht parsen. Fehler: ${e.message}`);
    }

    if (!RESEND_API_KEY) throw new Error("Konfigurationsfehler: 'RESEND_API_KEY' fehlt in den Umgebungsvariablen.");
    if (!FROM_EMAIL) throw new Error("Konfigurationsfehler: 'FROM_EMAIL' fehlt in den Umgebungsvariablen.");
    
    const { submissionId, emailFieldId, adminEmail, pdfDataUrl } = payload;

    // Spezifischere Überprüfungen für klarere Fehlermeldungen
    if (!adminEmail) {
      console.error("Validierungsfehler: 'adminEmail' fehlt oder ist leer im Payload:", payload);
      throw new Error("Parameter 'adminEmail' ist erforderlich und wurde nicht im Payload gefunden.");
    }
    if (!pdfDataUrl) {
      console.error("Validierungsfehler: 'pdfDataUrl' fehlt oder ist leer im Payload:", payload);
      throw new Error("Parameter 'pdfDataUrl' (PDF-Daten) ist erforderlich und wurde nicht im Payload gefunden.");
    }
    if (!submissionId) throw new Error("Parameter 'submissionId' ist erforderlich.");
    if (!emailFieldId) throw new Error("Parameter 'emailFieldId' ist erforderlich.");

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: submission, error: dbError } = await supabaseAdmin
      .from('submissions')
      .select('data, verification_token')
      .eq('id', submissionId)
      .single();
    
    if (dbError || !submission) {
        console.error("DB Error:", dbError);
        throw new Error('Einreichung nicht gefunden.');
    }

    const recipientEmail = submission.data[emailFieldId];
    const verificationToken = submission.verification_token;

    if (!recipientEmail || !verificationToken) {
        throw new Error('E-Mail-Adresse des Empfängers oder Verifizierungs-Token fehlen in der Einreichung.');
    }

    // Task 1: Send notification with PDF to admin
    const pdfBase64 = pdfDataUrl.split(',')[1];
    const adminEmailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: `Formular-Builder <${FROM_EMAIL}>`,
        to: adminEmail,
        subject: 'Neue Formulareinreichung',
        html: `<p>Eine neue Einreichung wurde über das Formular getätigt. Das ausgefüllte Dokument finden Sie im Anhang.</p>`,
        attachments: [{
            filename: `beitrittserklaerung-${submissionId}.pdf`,
            content: pdfBase64,
        }]
      }),
    });

    if (!adminEmailRes.ok) {
        const errorBody = await adminEmailRes.json();
        console.error('Failed to send admin email via Resend:', errorBody);
        const resendMessage = errorBody.message || JSON.stringify(errorBody);
        throw new Error(`Fehler beim Senden der Admin-Benachrichtigung: "${resendMessage}"`);
    }

    // Task 2: Send verification email to user
    const verificationUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/verify-submission?token=${verificationToken}`;
    const userEmailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: `Formular-Builder <${FROM_EMAIL}>`,
        to: recipientEmail,
        subject: 'Bitte bestätigen Sie Ihre Einreichung',
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.6;">
            <h2>Vielen Dank für Ihre Einreichung!</h2>
            <p>Bitte klicken Sie auf den folgenden Link, um Ihre E-Mail-Adresse zu bestätigen und Ihre Einreichung abzuschließen:</p>
            <a href="${verificationUrl}" style="background-color: #007aff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Einreichung bestätigen</a>
            <p style="margin-top: 20px;">Wenn Sie dieses Formular nicht eingereicht haben, können Sie diese E-Mail einfach ignorieren.</p>
          </div>
        `,
      }),
    });
    
    if (!userEmailRes.ok) {
        const errorBody = await userEmailRes.json();
        console.error('Failed to send user email via Resend:', errorBody);
        const resendMessage = errorBody.message || JSON.stringify(errorBody);
        throw new Error(`Admin-Benachrichtigung gesendet, aber Fehler beim Senden der Verifizierungs-E-Mail: "${resendMessage}"`);
    }

    return new Response(JSON.stringify({ message: "Emails sent successfully" }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Unerwarteter Fehler in der Funktion:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
