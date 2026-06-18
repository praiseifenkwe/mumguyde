import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';

export default function CompleteScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeArea>
      <View style={styles.container}>
        <View style={styles.content}>
          <Ionicons name="checkmark-circle" size={80} color={colors.success} style={styles.emoji} />
          <Text style={styles.title}>{t('onboarding.complete.title')}</Text>
          <Text style={styles.subtitle}>{t('onboarding.complete.subtitle')}</Text>
        </View>
        <Button
          title={t('common.continue')}
          onPress={() => router.push('/(auth)/email')}
          style={styles.button}
        />
        <View style={styles.privacyRow}>
          <Text style={styles.privacyText}>By continuing, you agree to our </Text>
          <TouchableOpacity onPress={() => router.push('/privacy')} accessibilityRole="link">
            <Text style={styles.privacyLink}>Privacy Policy</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 24, paddingTop: 24 },
    content: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emoji: { fontSize: 80, marginBottom: 24 },
    title: { fontSize: 28, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: 12 },
    subtitle: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 24 },
    button: {},
    privacyRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' },
    privacyText: { fontSize: 13, color: colors.textSecondary },
    privacyLink: { fontSize: 13, color: colors.primary, textDecorationLine: 'underline' },
  });
}
