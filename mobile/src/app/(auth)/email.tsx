import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { supabase } from '../../services/supabase';
import { storage } from '../../services/storage';

export default function EmailScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSendOTP() {
    setError('');
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      // TEMPORARY TEST BYPASS — see TESTING_NOTES.md. Skips the real OTP
      // email send (which was hitting Supabase's rate limit) when enabled.
      const devLoginEnabled = process.env.EXPO_PUBLIC_DEV_LOGIN_ENABLED === 'true';
      if (!devLoginEnabled) {
        const { error: authError } = await supabase.auth.signInWithOtp({
          email: trimmed,
          options: { shouldCreateUser: true },
        });
        if (authError) throw authError;
      }

      await storage.setPendingUserData({
        ...(await storage.getPendingUserData() ?? {}),
        email: trimmed,
      });

      router.push({ pathname: '/(auth)/verify', params: { email: trimmed } });
    } catch (err: any) {
      setError(err.message ?? t('common.error'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeArea>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.container}>
          <Ionicons name="mail" size={56} color={colors.primary} style={styles.emoji} />
          <Text style={styles.title}>{t('auth.emailTitle')}</Text>
          <Text style={styles.subtitle}>{t('auth.emailSubtitle')}</Text>

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder={t('auth.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoFocus
            error={error}
          />

          <Button
            title={t('auth.sendCode')}
            onPress={handleSendOTP}
            loading={loading}
            disabled={!email.trim()}
            style={styles.button}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 24, paddingTop: 48 },
    emoji: { marginBottom: 16 },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 8 },
    subtitle: { fontSize: 15, color: colors.textSecondary, marginBottom: 40, lineHeight: 22 },
    button: { marginTop: 8 },
  });
}
