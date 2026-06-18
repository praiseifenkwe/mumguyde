import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { supabase } from '../../services/supabase';
import { useUserStore } from '../../store/userStore';
import { storage } from '../../services/storage';
import type { UserProfile } from '../../types/app';

export default function VerifyScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { email } = useLocalSearchParams<{ email: string }>();
  const setProfile = useUserStore((s) => s.setProfile);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleVerify() {
    setError('');
    if (code.length !== 6) {
      setError('Please enter the 6-digit code');
      return;
    }

    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.verifyOtp({
        email: email!,
        token: code,
        type: 'email',
      });

      if (authError) throw authError;
      if (!data.user) throw new Error('Verification failed');

      const pendingData = await storage.getPendingUserData();
      const profileData: UserProfile = {
        id: data.user.id,
        email: email!,
        language: pendingData?.language ?? 'en',
        status: (pendingData?.status as 'pregnant' | 'delivered') ?? 'pregnant',
        due_date: pendingData?.due_date ?? null,
        baby_dob: pendingData?.baby_dob ?? null,
        onboarding_complete: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await supabase.from('users').upsert({
        id: profileData.id,
        email: profileData.email,
        language: profileData.language,
        status: profileData.status,
        due_date: profileData.due_date,
        baby_dob: profileData.baby_dob,
        onboarding_complete: true,
      });

      setProfile(profileData);
      await storage.setOnboardingComplete(true);
      await storage.clearPendingUserData();

      router.replace('/(tabs)/');
    } catch (err: any) {
      setError(err.message ?? t('common.error'));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!email) return;
    await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  }

  return (
    <SafeArea>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.container}>
          <Ionicons name="key" size={56} color={colors.primary} style={styles.emoji} />
          <Text style={styles.title}>{t('auth.verifyTitle')}</Text>
          <Text style={styles.subtitle}>{t('auth.verifySubtitle', { email: email ?? '' })}</Text>

          <Input
            label="Verification Code"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            placeholder={t('auth.codePlaceholder')}
            keyboardType="number-pad"
            autoFocus
            error={error}
          />

          <Button
            title={t('auth.verify')}
            onPress={handleVerify}
            loading={loading}
            disabled={code.length !== 6}
            style={styles.button}
          />

          <View style={styles.footer}>
            <Text style={styles.hint}>{t('auth.noEmail')}</Text>
            <TouchableOpacity onPress={handleResend} accessibilityRole="button">
              <Text style={styles.resendLink}>{t('auth.resend')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 24, paddingTop: 48 },
    emoji: { fontSize: 56, marginBottom: 16 },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 8 },
    subtitle: { fontSize: 15, color: colors.textSecondary, marginBottom: 40, lineHeight: 22 },
    button: { marginTop: 8 },
    footer: { marginTop: 24, alignItems: 'center', gap: 8 },
    hint: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
    resendLink: { fontSize: 14, color: colors.primary, fontWeight: '600' },
  });
}
