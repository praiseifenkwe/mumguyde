import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { storage } from '../services/storage';
import { useTheme } from '../hooks/useTheme';
import { useState } from 'react';

export default function Index() {
  const { session, isLoading } = useAuthStore();
  const { colors } = useTheme();
  const [onboardingComplete, setOnboardingComplete] = useState<boolean | null>(null);

  useEffect(() => {
    storage.getOnboardingComplete().then(setOnboardingComplete);
  }, []);

  if (isLoading || onboardingComplete === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!session) {
    if (!onboardingComplete) {
      return <Redirect href="/(onboarding)/welcome" />;
    }
    return <Redirect href="/(auth)/email" />;
  }

  if (!onboardingComplete) {
    return <Redirect href="/(onboarding)/welcome" />;
  }

  return <Redirect href="/(tabs)/" />;
}
