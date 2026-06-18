import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';

type IconSpec = { family: 'ionicons' | 'material-community'; name: string };

const FEATURES: { icon: IconSpec; text: string }[] = [
  { icon: { family: 'material-community', name: 'human-pregnant' }, text: 'Week-by-week pregnancy guide' },
  { icon: { family: 'material-community', name: 'needle' }, text: 'Baby vaccine reminders' },
  { icon: { family: 'ionicons', name: 'earth' }, text: 'Available in 4 Nigerian languages' },
  { icon: { family: 'material-community', name: 'robot-outline' }, text: 'Ask MamaBot any health question' },
];

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeArea style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <MaterialCommunityIcons name="mother-nurse" size={72} color={colors.primary} />
          <Text style={styles.appName}>{t('common.appName')}</Text>
        </View>
        <Text style={styles.title}>{t('onboarding.welcome.title')}</Text>
        <Text style={styles.subtitle}>{t('onboarding.welcome.subtitle')}</Text>

        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f.text} style={styles.featureRow}>
              <View style={styles.featureEmoji}>
                {f.icon.family === 'ionicons' ? (
                  <Ionicons name={f.icon.name as any} size={22} color={colors.primary} />
                ) : (
                  <MaterialCommunityIcons name={f.icon.name as any} size={22} color={colors.primary} />
                )}
              </View>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.disclaimer}>{t('common.disclaimer')}</Text>
      </View>

      <View style={styles.footer}>
        <Button
          title={t('onboarding.welcome.getStarted')}
          onPress={() => router.push('/(onboarding)/language')}
        />
      </View>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { backgroundColor: colors.primaryLight },
    content: { flex: 1, paddingHorizontal: 24, paddingTop: 40, alignItems: 'center' },
    logoContainer: { alignItems: 'center', marginBottom: 32 },
    appName: { fontSize: 32, fontWeight: '800', color: colors.primary, marginTop: 8 },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: 12 },
    subtitle: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 24, marginBottom: 40 },
    features: { width: '100%', gap: 16, marginBottom: 32 },
    featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    featureEmoji: { width: 36, alignItems: 'center' },
    featureText: { fontSize: 15, color: colors.text, flex: 1 },
    disclaimer: { fontSize: 11, color: colors.textLight, textAlign: 'center', lineHeight: 16, paddingHorizontal: 8 },
    footer: { paddingHorizontal: 24, paddingBottom: 16 },
  });
}
