import { Redirect } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { useEffect, useState } from 'react';

export default function Index() {
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setHasSession(false);
      setReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setHasSession(!!session);
      setReady(true);
    });
  }, []);

  if (!ready) return null;
  return <Redirect href={hasSession ? '/dashboard' : '/welcome'} />;
}
