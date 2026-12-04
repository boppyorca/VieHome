import React from 'react';
import { Redirect } from 'expo-router';
import { useApp } from '@/context/AppContext';

export default function EntryRedirect() {
  const { state } = useApp();
  if (!state.account.hasCompletedSetup) {
    return <Redirect href="/setup" />;
  }
  return <Redirect href="/(tabs)/rooms" />;
}
