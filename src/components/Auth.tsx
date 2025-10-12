import React, { useState } from 'react';
import { supabase } from '../supabase/client';
import Button from './Button';

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage('Registrierung erfolgreich! Bitte überprüfen Sie Ihre E-Mails, um Ihr Konto zu bestätigen.');
      }
    } catch (error: any) {
        if (error.message.includes("Invalid login credentials")) {
            setError("Falsche E-Mail oder Passwort.");
        } else if (error.message.includes("User already registered")) {
            setError("Ein Benutzer mit dieser E-Mail-Adresse existiert bereits.");
        } else if (error.message.includes("To disable email confirmation")) {
             setError("Ein Fehler ist aufgetreten. Der Administrator muss die E-Mail-Bestätigung in den Projekteinstellungen aktivieren.");
        }
        else {
            setError(error.message);
        }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-blue-950">
      <div className="w-full max-w-md p-8 space-y-8 bg-blue-900 rounded-2xl shadow-xl border border-blue-700">
        <div>
          <h2 className="text-3xl font-bold text-center text-gray-100">
            {isLogin ? 'Anmelden' : 'Registrieren'}
          </h2>
          <p className="mt-2 text-center text-gray-400">
            {isLogin ? 'Noch kein Konto?' : 'Bereits ein Konto?'}{' '}
            <button
              onClick={() => {
                  setIsLogin(!isLogin);
                  setError(null);
                  setMessage(null);
              }}
              className="font-medium text-blue-400 hover:underline"
            >
              {isLogin ? 'Registrieren' : 'Anmelden'}
            </button>
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleAuth}>
          <div className="space-y-4 rounded-md">
            <div>
              <label htmlFor="email-address" className="sr-only">E-Mail Adresse</label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="relative block w-full px-3 py-3 bg-blue-800 text-gray-100 placeholder-gray-400 border border-blue-700 rounded-lg appearance-none focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                placeholder="E-Mail Adresse"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">Passwort</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="relative block w-full px-3 py-3 bg-blue-800 text-gray-100 placeholder-gray-400 border border-blue-700 rounded-lg appearance-none focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                placeholder="Passwort"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && <p className="text-sm text-center text-red-400">{error}</p>}
          {message && <p className="text-sm text-center text-green-400">{message}</p>}

          <div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Wird geladen...' : (isLogin ? 'Anmelden' : 'Registrieren')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Auth;