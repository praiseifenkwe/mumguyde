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
  Modal,
  Pressable,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format, isValid, parseISO } from 'date-fns';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { SafeArea } from '../components/ui/SafeArea';
import { useTheme } from '../hooks/useTheme';
import type { ThemeColors, ThemeMode } from '../hooks/useTheme';
import { supabase } from '../services/supabase';
import { useUserStore } from '../store/userStore';
import { useAuthStore } from '../store/authStore';
import i18n from '../i18n';
import type { Language, UserStatus } from '../types/app';

const LANGUAGES: { code: Language; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'yo', label: 'Yoruba', nativeLabel: 'Yorùbá' },
  { code: 'ig', label: 'Igbo', nativeLabel: 'Igbo' },
  { code: 'ha', label: 'Hausa', nativeLabel: 'Hausa' },
];

const THEME_MODES: { mode: ThemeMode; label: string; icon: string }[] = [
  { mode: 'light', label: 'Light', icon: 'sunny-outline' },
  { mode: 'dark', label: 'Dark', icon: 'moon-outline' },
  { mode: 'system', label: 'System', icon: 'phone-portrait-outline' },
];

const STATUS_OPTIONS: { value: UserStatus; label: string; icon: string }[] = [
  { value: 'pregnant', label: 'Pregnant', icon: 'human-pregnant' },
  { value: 'delivered', label: 'Baby Arrived', icon: 'baby-face-outline' },
];

type ActiveSheet = 'language' | 'status' | null;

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
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  if (!profile) return null;

  async function handleLanguageChange(lang: Language) {
    setActiveSheet(null);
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

  function handleStatusChange(value: UserStatus) {
    setActiveSheet(null);
    setStatus(value);
    setDateInput(value === 'pregnant' ? (profile!.due_date ?? '') : (profile!.baby_dob ?? ''));
    setDateError('');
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
        setDateError('Birth date cannot be in the future');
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

  const currentLanguage = LANGUAGES.find((l) => l.code === profile.language);
  const currentStatusLabel = STATUS_OPTIONS.find((s) => s.value === status)?.label ?? '';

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
          <Ionicons name="close" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Preferences group */}
        <Text style={styles.groupLabel}>Preferences</Text>
        <View style={styles.group}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => setActiveSheet('language')}
            accessibilityRole="button"
            accessibilityLabel="Change language"
          >
            <View style={styles.rowIconBox}>
              <Ionicons name="language-outline" size={18} color={colors.textSecondary} />
            </View>
            <Text style={styles.rowLabel}>Language</Text>
            <View style={styles.rowRight}>
              {savingLang ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={styles.rowValue}>{currentLanguage?.nativeLabel}</Text>
              )}
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.rowColumn}>
            <View style={styles.rowColumnHeader}>
              <View style={styles.rowIconBox}>
                <Ionicons name="contrast-outline" size={18} color={colors.textSecondary} />
              </View>
              <Text style={styles.rowLabel}>Appearance</Text>
            </View>
            <View style={styles.segmented}>
              {THEME_MODES.map((opt) => (
                <TouchableOpacity
                  key={opt.mode}
                  style={[styles.segment, mode === opt.mode && styles.segmentActive]}
                  onPress={() => setMode(opt.mode)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: mode === opt.mode }}
                  accessibilityLabel={opt.label}
                >
                  <Ionicons
                    name={opt.icon as any}
                    size={16}
                    color={mode === opt.mode ? colors.primary : colors.textSecondary}
                  />
                  <Text style={[styles.segmentText, mode === opt.mode && styles.segmentTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Pregnancy status group */}
        <Text style={styles.groupLabel}>My Status</Text>
        <View style={styles.group}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => setActiveSheet('status')}
            accessibilityRole="button"
            accessibilityLabel="Change status"
          >
            <View style={styles.rowIconBox}>
              <MaterialCommunityIcons
                name={status === 'pregnant' ? 'human-pregnant' : 'baby-face-outline'}
                size={18}
                color={colors.textSecondary}
              />
            </View>
            <Text style={styles.rowLabel}>Status</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowValue}>{currentStatusLabel}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.dateSection}>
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
            <Text style={styles.hint}>Format: YYYY-MM-DD (e.g. 2026-06-01)</Text>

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
        </View>

        {/* Account group */}
        <Text style={styles.groupLabel}>Account</Text>
        <View style={styles.group}>
          <View style={styles.row}>
            <View style={styles.rowIconBox}>
              <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
            </View>
            <Text style={styles.rowLabel}>Email</Text>
            <Text style={[styles.rowValue, styles.rowValueOnly]} numberOfLines={1}>{profile.email}</Text>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push('/privacy')}
            accessibilityRole="button"
          >
            <View style={styles.rowIconBox}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.textSecondary} />
            </View>
            <Text style={styles.rowLabel}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={handleSignOut}
          accessibilityRole="button"
        >
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={styles.bottomPad} />
      </ScrollView>

      {/* Select sheets */}
      <Modal visible={activeSheet === 'language'} transparent animationType="fade" onRequestClose={() => setActiveSheet(null)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setActiveSheet(null)} />
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Language</Text>
          {LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              style={styles.sheetOption}
              onPress={() => handleLanguageChange(l.code)}
              accessibilityRole="radio"
              accessibilityState={{ checked: profile.language === l.code }}
            >
              <View>
                <Text style={styles.sheetOptionText}>{l.nativeLabel}</Text>
                {l.nativeLabel !== l.label && <Text style={styles.sheetOptionSubText}>{l.label}</Text>}
              </View>
              {profile.language === l.code && <Ionicons name="checkmark" size={20} color={colors.primary} />}
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      <Modal visible={activeSheet === 'status'} transparent animationType="fade" onRequestClose={() => setActiveSheet(null)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setActiveSheet(null)} />
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Status</Text>
          {STATUS_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={styles.sheetOption}
              onPress={() => handleStatusChange(opt.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: status === opt.value }}
            >
              <View style={styles.sheetOptionRow}>
                <MaterialCommunityIcons name={opt.icon as any} size={18} color={colors.textSecondary} />
                <Text style={styles.sheetOptionText}>{opt.label}</Text>
              </View>
              {status === opt.value && <Ionicons name="checkmark" size={20} color={colors.primary} />}
            </TouchableOpacity>
          ))}
        </View>
      </Modal>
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
    closeBtn: { padding: 4, minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
    scroll: { flex: 1 },

    groupLabel: {
      fontSize: 13, fontWeight: '700', color: colors.textSecondary,
      textTransform: 'uppercase', letterSpacing: 0.5,
      marginTop: 24, marginBottom: 8, marginHorizontal: 16,
    },
    group: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      marginHorizontal: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    divider: { height: 1, backgroundColor: colors.borderLight, marginLeft: 16 },

    row: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingHorizontal: 16, paddingVertical: 14, minHeight: 52,
    },
    rowColumn: { paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    rowColumnHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowIconBox: { width: 22, alignItems: 'center' },
    rowLabel: { fontSize: 15, color: colors.text, flex: 1 },
    rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    rowValue: { fontSize: 14, color: colors.textSecondary },
    rowValueOnly: { flex: 1, textAlign: 'right' },

    segmented: {
      flexDirection: 'row', backgroundColor: colors.borderLight,
      borderRadius: 10, padding: 3, gap: 3,
    },
    segment: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 6, paddingVertical: 9, borderRadius: 8,
    },
    segmentActive: { backgroundColor: colors.surface },
    segmentText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
    segmentTextActive: { color: colors.primary },

    dateSection: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 },
    label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 },
    input: {
      height: 50,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 16,
      fontSize: 17,
      color: colors.text,
      backgroundColor: colors.background,
    },
    inputError: { borderColor: colors.danger },
    fieldError: { fontSize: 13, color: colors.danger, marginTop: 6 },
    hint: { fontSize: 12, color: colors.textLight, marginTop: 6, marginBottom: 14 },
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

    signOutBtn: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
      marginHorizontal: 16,
      marginTop: 28,
      borderRadius: 14,
      paddingVertical: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      minHeight: 50,
    },
    signOutText: { fontSize: 15, fontWeight: '700', color: colors.danger },
    bottomPad: { height: 40 },

    sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
    sheet: {
      position: 'absolute', left: 0, right: 0, bottom: 0,
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20, borderTopRightRadius: 20,
      paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32,
    },
    sheetTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
    sheetOption: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borderLight,
    },
    sheetOptionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    sheetOptionText: { fontSize: 16, color: colors.text },
    sheetOptionSubText: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  });
}
