import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeArea } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { LANGUAGES } from '../../types/app';
import type { Language } from '../../types/app';
import { storage } from '../../services/storage';

export default function LanguageScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [selected, setSelected] = useState<Language>('en');

  async function handleContinue() {
    await i18n.changeLanguage(selected);
    await storage.setLanguage(selected);

    const existing = await storage.getPendingUserData();
    await storage.setPendingUserData({ ...(existing ?? {}), language: selected });

    router.push('/(onboarding)/status');
  }

  return (
    <SafeArea>
      <View style={styles.container}>
        <Text style={styles.title}>{t('onboarding.language.title')}</Text>
        <Text style={styles.subtitle}>{t('onboarding.language.subtitle')}</Text>

        <View style={styles.options}>
          {LANGUAGES.map((lang) => (
            <TouchableOpacity
              key={lang.code}
              style={[styles.option, selected === lang.code && styles.optionSelected]}
              onPress={() => setSelected(lang.code)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected === lang.code }}
              accessibilityLabel={lang.label}
            >
              <Text style={[styles.optionLabel, selected === lang.code && styles.optionLabelSelected]}>
                {lang.nativeLabel}
              </Text>
              <Text style={styles.optionSubLabel}>{lang.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button title={t('common.continue')} onPress={handleContinue} style={styles.button} />
      </View>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 24, paddingTop: 48 },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 8 },
    subtitle: { fontSize: 15, color: colors.textSecondary, marginBottom: 40 },
    options: { gap: 12, marginBottom: 40 },
    option: {
      borderWidth: 2,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 20,
      backgroundColor: colors.surface,
    },
    optionSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    optionLabel: { fontSize: 20, fontWeight: '700', color: colors.text },
    optionLabelSelected: { color: colors.primary },
    optionSubLabel: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
    button: { marginTop: 'auto' },
  });
}
