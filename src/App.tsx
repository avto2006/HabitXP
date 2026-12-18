import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';
import { HabitXpApp } from './components/HabitXpApp';
import { LoginPage } from './components/LoginPage';
import { supabase } from './lib/supabaseClient';
import { verifyAuthorizedUser } from './services/authGuard';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(supabase));
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;

    let active = true;

    const validateSession = async (sessionUser: User | null) => {
      if (!sessionUser) {
        if (active) {
          setUser(null);
          setCheckingSession(false);
        }
        return;
      }

      const result = await verifyAuthorizedUser(sessionUser);
      if (!active) return;

      if (result.ok && result.user) {
        setUser(result.user);
        setAuthError(null);
      } else {
        setUser(null);
        setAuthError(result.error ?? null);
      }
      setCheckingSession(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      validateSession(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
        return;
      }
      validateSession(session.user);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1E0E45] via-[#3B1D7A] to-[#4F2B9E] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-purple-200" />
      </div>
    );
  }

  if (user) {
    return (
      <HabitXpApp
        user={user}
        onSignedOut={() => {
          setUser(null);
          setAuthError(null);
        }}
      />
    );
  }

  return (
    <LoginPage
      externalError={authError}
      onAuthenticated={(authedUser) => {
        setAuthError(null);
        setUser(authedUser);
      }}
    />
  );
}

export default App;
