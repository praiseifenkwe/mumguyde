import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format, addWeeks, isValid, parseISO } from 'date-fns';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { SafeArea } from '../components/ui/SafeArea';
import { useTheme } from '../hooks/useTheme';
import type { ThemeColors, ThemeMode } from '../hooks/useTheme';
import { supabase } from '../services/supabase';
import { useUserStore } from '../store/userStore';
import { useAuthStore } from '../store/authStore';
import i18n from '../i18n';
import type { Language, UserStatus } from '../types/app';

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'yo', label: 'Yorùbá' },
  { code: 'ig', label: 'Igbo' },
  { code: 'ha', label: 'Hausa' },
];

const THEME_MODES: { mode: ThemeMode; label: string; icon: string }[] = [
  { mode: 'light', label: 'Light', icon: 'sunny-outline' },
  { mode: 'dark', label: 'Dark', icon: 'moon-outline' },
  { mode: 'system', label: 'System', icon: 'phone-portrait-outline' },
];

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { colors, mode, setMode } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const profile = useUserStore((s) => s.profile);
  const updateProfile = useUserStore((s) => s.updateProfile);
  const setProfile = useUserStore((s) => s.setProfile);

  const [savingLang, setSavingLang] = useState(false);
  const [status, setStatus] = useState<UserStatus>(profile?.status ?? 'pregnant');
  const [dateInput, setDateInput] = useState(
    profile?.status === 'pregnant'
      ? (profile?.due_date ?? '')
      : (profile?.baby_dob ?? '')
  );
  const [dateError, setDateError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  if (!profile) return null;

  async function handleLanguageChange(lang: Language) {
    if (lang === profile!.language) return;
    setSavingLang(true);
    await i18n.changeLanguage(lang);
    const { error } = await supabase
      .from('users')
      .update({ language: lang, updated_at: new Date().toISOString() })
      .eq('id', profile!.id);
    if (!error) updateProfile({ language: lang });
    setSavingLang(false);
  }

  function parseDateInput(raw: string): Date | null {
    const patterns = [
      /^\d{4}-\d{2}-\d{2}$/,
      /^\d{2}\/\d{2}\/\d{4}$/,
      /^\d{2}-\d{2}-\d{4}$/,
    ];
    for (const pat of patterns) {
      if (pat.test(raw)) {
        const parts = raw.includes('/')
          ? raw.split('/').reverse().join('-')
          : raw.includes('-') && raw.indexOf('-') === 2
          ? raw.split('-').reverse().join('-')
          : raw;
        const d = parseISO(parts);
        if (isValid(d)) return d;
      }
    }
    return null;
  }

  async function handleSaveProfile() {
    setDateError('');
    const date = parseDateInput(dateInput);
    if (!date) {
      setDateError('Please enter a valid date (YYYY-MM-DD)');
      return;
    }

    const today = new Date();
    let updates: Partial<{ status: UserStatus; due_date: string | null; baby_dob: string | null }> = {
      status,
    };

    if (status === 'pregnant') {
      if (date < today) {
        setDateError('Due date must be in the future');
        return;
      }
      updates.due_date = format(date, 'yyyy-MM-dd');
      updates.baby_dob = null;
    } else {
      if (date > today) {
        setDateError("Birth date cannot be in the future");
        return;
      }
      updates.baby_dob = format(date, 'yyyy-MM-dd');
      updates.due_date = null;
    }

    setSavingProfile(true);
    const { error } = await supabase
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', profile.id);

    if (error) {
      Alert.alert('Error', 'Could not save your changes. Please try again.');
    } else {
      updateProfile(updates);
      Alert.alert('Saved', 'Your profile has been updated.');
    }
    setSavingProfile(false);
  }

  async function handleSignOut() {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await supabase.auth.signOut();
            setProfile(null);
            router.replace('/(auth)/email');
          },
        },
      ]
    );
  }

  return (
    <SafeArea edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={styles.closeBtn}
        >
          <Text style={styles.closeBtnText}>{t('common.close')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Language */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Language / Ede / Asụsụ / Harshe</Text>
          {savingLang && <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />}
          <View style={styles.langGrid}>
            {LANGUAGES.map((l) => (
              <TouchableOpacity
                key={l.code}
                style={[styles.langBtn, profile.language === l.code && styles.langBtnActive]}
                onPress={() => handleLanguageChange(l.code)}
                accessibilityRole="button"
                accessibilityLabel={l.label}
              >
                <Text style={[styles.langBtnText, profile.language === l.code && styles.langBtnTextActive]}>
                  {l.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.themeRow}>
            {THEME_MODES.map((opt) => (
              <TouchableOpacity
                key={opt.mode}
                style={[styles.themeBtn, mode === opt.mode && styles.themeBtnActive]}
                onPress={() => setMode(opt.mode)}
                accessibilityRole="radio"
                accessibilityState={{ checked: mode === opt.mode }}
                accessibilityLabel={opt.label}
              >
                <Ionicons
                  name={opt.icon as any}
                  size={20}
                  color={mode === opt.mode ? colors.primary : colors.textSecondary}
                />
                <Text style={[styles.themeBtnText, mode === opt.mode && styles.themeBtnTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Status & Date */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Status</Text>

          <View style={styles.statusRow}>
            <TouchableOpacity
              style={[styles.statusBtn, status === 'pregnant' && styles.statusBtnActive]}
              onPress={() => {
                setStatus('pregnant');
                setDateInput(profile.due_date ?? '');
                setDateError('');
              }}
              accessibilityRole="button"
            >
              <Text style={[styles.statusBtnText, status === 'pregnant' && styles.statusBtnTextActive]}>
                <MaterialCommunityIcons name="human-pregnant" size={14} color={status === 'pregnant' ? colors.primary : colors.textSecondary} /> Pregnant
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.statusBtn, status === 'delivered' && styles.statusBtnActive]}
              onPress={() => {
                setStatus('delivered');
                setDateInput(profile.baby_dob ?? '');
                setDateError('');
              }}
              accessibilityRole="button"
            >
              <Text style={[styles.statusBtnText, status === 'delivered' && styles.statusBtnTextActive]}>
                <MaterialCommunityIcons name="baby-face-outline" size={14} color={status === 'delivered' ? colors.primary : colors.textSecondary} /> Baby Arrived
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>
            {status === 'pregnant' ? 'Estimated Due Date' : "Baby's Date of Birth"}
          </Text>
          <TextInput
            style={[styles.input, dateError ? styles.inputError : null]}
            value={dateInput}
            onChangeText={(v) => { setDateInput(v); setDateError(''); }}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textLight}
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
            accessibilityLabel="Date input"
          />
          {dateError ? <Text style={styles.fieldError}>{dateError}</Text> : null}
          <Text style={styles.hint}>Format: YYYY-MM-DD (e.g. 2025-06-01)</Text>

          <TouchableOpacity
            style={[styles.saveBtn, savingProfile && styles.saveBtnDisabled]}
            onPress={handleSaveProfile}
            disabled={savingProfile}
            accessibilityRole="button"
          >
            {savingProfile
              ? <ActivityIndicator size="small" color={colors.white} />
              : <Text style={styles.saveBtnText}>Save Changes</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Account */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <Text style={styles.emailText}>{profile.email}</Text>
          <TouchableOpacity
            style={styles.privacyLink}
            onPress={() => router.push('/privacy')}
            accessibilityRole="button"
          >
            <Text style={styles.privacyLinkText}>Privacy Policy</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={handleSignOut}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={styles.bottomPad} />
      </ScrollView>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    title: { fontSize: 20, fontWeight: '700', color: colors.text },
    closeBtn: { padding: 4 },
    closeBtnText: { fontSize: 16, color: colors.primary, fontWeight: '600' },
    scroll: { flex: 1 },
    section: {
      paddingHorizontal: 16,
      paddingVertical: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 14,
    },
    spinner: { marginBottom: 8 },
    langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    langBtn: {
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    langBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    langBtnText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    langBtnTextActive: { color: colors.primary },
    themeRow: { flexDirection: 'row', gap: 10 },
    themeBtn: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      gap: 6,
    },
    themeBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    themeBtnText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    themeBtnTextActive: { color: colors.primary },
    statusRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    statusBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
    },
    statusBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    statusBtnText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    statusBtnTextActive: { color: colors.primary },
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
    fieldError: { fontSize: 13, color: colors.danger, marginTop: 6 },
    hint: { fontSize: 12, color: colors.textLight, marginTop: 6, marginBottom: 16 },
    saveBtn: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      minHeight: 50,
      justifyContent: 'center',
    },
    saveBtnDisabled: { opacity: 0.6 },
    saveBtnText: { fontSize: 16, fontWeight: '700', color: colors.white },
    emailText: { fontSize: 15, color: colors.text, marginBottom: 12 },
    privacyLink: { paddingVertical: 4 },
    privacyLinkText: { fontSize: 14, color: colors.primary, fontWeight: '600' },
    signOutBtn: {
      marginHorizontal: 16,
      marginTop: 24,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: colors.danger,
      minHeight: 50,
      justifyContent: 'center',
    },
    signOutText: { fontSize: 16, fontWeight: '700', color: colors.danger },
    bottomPad: { height: 40 },
  });
}
