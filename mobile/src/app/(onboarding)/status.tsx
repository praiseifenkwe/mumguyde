import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import type { UserStatus } from '../../types/app';
import { storage } from '../../services/storage';

export default function StatusScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [selected, setSelected] = useState<UserStatus | null>(null);

  async function handleContinue() {
    if (!selected) return;

    const existing = await storage.getPendingUserData();
    await storage.setPendingUserData({ ...(existing ?? {}), status: selected });

    router.push('/(onboarding)/dates');
  }

  const options: { value: UserStatus; label: string; icon: string }[] = [
    { value: 'pregnant', label: t('onboarding.status.pregnant'), icon: 'human-pregnant' },
    { value: 'delivered', label: t('onboarding.status.delivered'), icon: 'baby-face-outline' },
  ];

  return (
    <SafeArea>
      <View style={styles.container}>
        <TouchableOpacity onPress={router.back} style={styles.backButton} accessibilityRole="button" accessibilityLabel={t('common.back')}>
          <Text style={styles.backText}>← {t('common.back')}</Text>
        </TouchableOpacity>

        <Text style={styles.title}>{t('onboarding.status.title')}</Text>
        <Text style={styles.subtitle}>{t('onboarding.status.subtitle')}</Text>

        <View style={styles.options}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.option, selected === opt.value && styles.optionSelected]}
              onPress={() => setSelected(opt.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected === opt.value }}
              accessibilityLabel={opt.label}
            >
              <MaterialCommunityIcons name={opt.icon as any} size={40} color={selected === opt.value ? colors.primary : colors.text} />
              <Text style={[styles.optionLabel, selected === opt.value && styles.optionLabelSelected]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          title={t('common.continue')}
          onPress={handleContinue}
          disabled={!selected}
          style={styles.button}
        />
      </View>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 24, paddingTop: 24 },
    backButton: { marginBottom: 32 },
    backText: { fontSize: 15, color: colors.primary, fontWeight: '600' },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 8 },
    subtitle: { fontSize: 15, color: colors.textSecondary, marginBottom: 40 },
    options: { gap: 16, marginBottom: 40 },
    option: {
      borderWidth: 2,
      borderColor: colors.border,
      borderRadius: 20,
      padding: 24,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      backgroundColor: colors.surface,
    },
    optionSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    optionLabel: { fontSize: 18, fontWeight: '600', color: colors.text, flex: 1 },
    optionLabelSelected: { color: colors.primary },
    button: { marginTop: 'auto' },
  });
}
