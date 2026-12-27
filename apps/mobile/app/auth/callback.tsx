import React, { useEffect, useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { Platform } from 'react-native';
import { finishWebGoogleSignIn, googleAuthEnabled } from '../../src/google-auth';
import { Screen, Brand, Body, Button, ErrorText } from '../../src/ui';
export default function AuthCallback() {
  if (Platform.OS !== 'web' || !googleAuthEnabled) return <Redirect href='/'/>;
  return <HostedCallback/>;
}
function HostedCallback() {
  const router = useRouter();
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    void finishWebGoogleSignIn().then(() => {if (alive) router.replace('/');}).catch(() => {if (alive) { router.replace('/auth/callback'); setError('Google sign-in did not complete. Please return and try again.'); }});
    return () => {alive = false;};
  }, [router]);
  return <Screen><Brand/><Body>{error ? 'Let’s try that again.' : 'Opening your private space…'}</Body><ErrorText message={error}/>{error ? <Button label='Return to sign-in' onPress={() => window.location.replace('/')}/> : null}</Screen>;
}
