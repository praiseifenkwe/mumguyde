import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Platform } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeArea } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { storage } from '../../services/storage';
import { addWeeks, format, isValid, parseISO } from 'date-fns';

export default function DatesScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [isPregnant, setIsPregnant] = useState<boolean | null>(null);
  const [dateInput, setDateInput] = useState('');
  const [useLMP, setUseLMP] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    storage.getPendingUserData().then((data) => {
      setIsPregnant(data?.status === 'pregnant');
    });
  }, []);

  function parseDateInput(raw: string): Date | null {
    const patterns = [
      /^(\d{4})-(\d{2})-(\d{2})$/,
      /^(\d{2})\/(\d{2})\/(\d{4})$/,
      /^(\d{2})-(\d{2})-(\d{4})$/,
    ];
    for (const pat of patterns) {
      const m = raw.match(pat);
      if (m) {
        const d = parseISO(raw.includes('/') ? `${m[3]}-${m[2]}-${m[1]}` : raw);
        if (isValid(d)) return d;
      }
    }
    return null;
  }

  async function handleContinue() {
    setError('');
    const date = parseDateInput(dateInput);
    if (!date) {
      setError('Please enter a valid date (YYYY-MM-DD)');
      return;
    }

    const today = new Date();

    let dueDate: string | null = null;
    let babyDob: string | null = null;

    if (isPregnant) {
      if (useLMP) {
        dueDate = format(addWeeks(date, 40), 'yyyy-MM-dd');
      } else {
        if (date < today) {
          setError('Due date must be in the future');
          return;
        }
        dueDate = format(date, 'yyyy-MM-dd');
      }
    } else {
      if (date > today) {
        setError('Birth date cannot be in the future');
        return;
      }
      babyDob = format(date, 'yyyy-MM-dd');
    }

    const existing = await storage.getPendingUserData();
    await storage.setPendingUserData({
      ...(existing ?? {}),
      ...(dueDate ? { due_date: dueDate } : {}),
      ...(babyDob ? { baby_dob: babyDob } : {}),
    });

    router.push('/(onboarding)/complete');
  }

  return (
    <SafeArea scrollable>
      <View style={styles.container}>
        <TouchableOpacity onPress={router.back} style={styles.backButton} accessibilityRole="button" accessibilityLabel={t('common.back')}>
          <Text style={styles.backText}>← {t('common.back')}</Text>
        </TouchableOpacity>

        <Text style={styles.title}>
          {isPregnant ? t('onboarding.dates.titlePregnant') : t('onboarding.dates.titleDelivered')}
        </Text>

        {isPregnant && (
          <View style={styles.toggle}>
            <TouchableOpacity
              style={[styles.toggleBtn, !useLMP && styles.toggleBtnActive]}
              onPress={() => setUseLMP(false)}
            >
              <Text style={[styles.toggleText, !useLMP && styles.toggleTextActive]}>Due Date</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, useLMP && styles.toggleBtnActive]}
              onPress={() => setUseLMP(true)}
            >
              <Text style={[styles.toggleText, useLMP && styles.toggleTextActive]}>Last Period (LMP)</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.label}>
          {isPregnant
            ? (useLMP ? t('onboarding.dates.lastPeriodLabel') : t('onboarding.dates.dueDateLabel'))
            : t('onboarding.dates.dobLabel')}
        </Text>
        <TextInput
          style={[styles.input, error ? styles.inputError : null]}
          value={dateInput}
          onChangeText={setDateInput}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textLight}
          keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
          accessibilityLabel="Date input"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Text style={styles.hint}>Format: YYYY-MM-DD (e.g. 2025-03-15)</Text>

        <Button title={t('common.continue')} onPress={handleContinue} style={styles.button} />
      </View>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 24, paddingTop: 24 },
    backButton: { marginBottom: 32 },
    backText: { fontSize: 15, color: colors.primary, fontWeight: '600' },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 24 },
    toggle: { flexDirection: 'row', backgroundColor: colors.borderLight, borderRadius: 12, padding: 4, marginBottom: 24 },
    toggleBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
    toggleBtnActive: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    toggleText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    toggleTextActive: { color: colors.primary },
    label: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 8 },
    input: {
      height: 52,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 16,
      fontSize: 18,
      color: colors.text,
      backgroundColor: colors.surface,
    },
    inputError: { borderColor: colors.danger },
    error: { fontSize: 13, color: colors.danger, marginTop: 6 },
    hint: { fontSize: 12, color: colors.textLight, marginTop: 6, marginBottom: 40 },
    button: {},
  });
}
