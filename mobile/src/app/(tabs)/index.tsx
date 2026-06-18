import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { DangerSignsBanner } from '../../components/home/DangerSignsBanner';
import { MenuButton } from '../../components/navigation/MenuButton';
import { useUser } from '../../hooks/useUser';
import { usePregnancyWeek } from '../../hooks/usePregnancyWeek';
import { useBabyAge, formatBabyAge } from '../../hooks/useBabyAge';
import { useWeeklyContent } from '../../hooks/useWeeklyContent';
import { useVaccineSchedule } from '../../hooks/useVaccineSchedule';
import { useAntenatalSchedule } from '../../hooks/useAntenatalSchedule';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import type { Language } from '../../types/app';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { profile } = useUser();

  if (!profile) return <LoadingSpinner />;

  if (profile.status === 'pregnant') {
    return <PregnancyHome profile={profile} />;
  }
  return <VaccineHome profile={profile} />;
}

function PregnancyHome({ profile }: { profile: NonNullable<ReturnType<typeof useUser>['profile']> }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [dangerOpen, setDangerOpen] = useState(false);
  const week = usePregnancyWeek(profile.due_date);
  const { content, loading } = useWeeklyContent(week, profile.language as Language);
  const { nextContact } = useAntenatalSchedule(profile.language as Language, week);

  return (
    <SafeArea edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MenuButton />
          <Text style={styles.greeting}>Hello Mama</Text>
        </View>
        {week === 0 ? (
          <View style={styles.setupPrompt}>
            <Ionicons name="calendar-outline" size={32} color={colors.primary} />
            <Text style={styles.setupPromptTitle}>Add your due date</Text>
            <Text style={styles.setupPromptBody}>
              We need your estimated due date to show week-by-week guidance.
            </Text>
            <TouchableOpacity
              style={styles.setupPromptBtn}
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
            >
              <Text style={styles.setupPromptBtnText}>Go to Settings</Text>
            </TouchableOpacity>
          </View>
        ) : (
        <>
        <Text style={styles.weekTitle}>{t('home.pregnancyMode.weekTitle', { week })}</Text>

        {loading ? (
          <LoadingSpinner />
        ) : content ? (
          <>
            <Card variant="success" style={styles.card}>
              <Text style={styles.cardLabel}>{t('home.pregnancyMode.babyDevelopment')}</Text>
              <Text style={styles.cardText}>{content.baby_development}</Text>
            </Card>
            <Card style={styles.card}>
              <Text style={styles.cardLabel}>{t('home.pregnancyMode.motherActions')}</Text>
              <Text style={styles.cardText}>{content.mother_actions}</Text>
            </Card>
            {content.nutrition_tip && (
              <Card style={styles.card}>
                <Text style={styles.cardLabel}><Ionicons name="nutrition-outline" size={12} color={colors.textSecondary} /> Nutrition Tip</Text>
                <Text style={styles.cardText}>{content.nutrition_tip}</Text>
              </Card>
            )}
          </>
        ) : null}

        {nextContact && (
          <Card variant="warning" style={styles.card}>
            <Text style={styles.cardLabel}>{t('home.pregnancyMode.nextVisit')}</Text>
            <Text style={styles.cardText}>
              {t('home.pregnancyMode.contactNumber', { number: nextContact.contact_number })} — Week {nextContact.gestational_week}
            </Text>
            <Text style={styles.cardSubText}>{nextContact.what_happens}</Text>
          </Card>
        )}
        </>
        )}

        <View style={styles.quickAccess}>
          <QuickAccessButton icon={{ family: 'ionicons', name: 'chatbubble-ellipses-outline' }} label={t('home.quickAccess.askQuestion')} onPress={() => router.push('/(tabs)/ask')} />
          <QuickAccessButton icon={{ family: 'ionicons', name: 'warning-outline' }} label={t('home.quickAccess.dangerSigns')} onPress={() => setDangerOpen(true)} />
          <QuickAccessButton icon={{ family: 'ionicons', name: 'map-outline' }} label={t('home.quickAccess.findCare')} onPress={() => router.push('/(tabs)/findcare')} />
          <QuickAccessButton icon={{ family: 'ionicons', name: 'clipboard-outline' }} label={t('home.quickAccess.vaccines')} onPress={() => router.push('/(tabs)/vaccines')} />
        </View>

        <DangerSignsBanner open={dangerOpen} onOpenChange={setDangerOpen} />
        <View style={styles.bottomPad} />
      </ScrollView>
    </SafeArea>
  );
}

function VaccineHome({ profile }: { profile: NonNullable<ReturnType<typeof useUser>['profile']> }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [dangerOpen, setDangerOpen] = useState(false);
  const babyAgeDays = useBabyAge(profile.baby_dob);
  const { nextDue, upcoming, loading } = useVaccineSchedule(babyAgeDays, profile.language as Language, profile.id);

  return (
    <SafeArea edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MenuButton />
          <Text style={styles.greeting}>Your Baby</Text>
        </View>
        <Text style={styles.weekTitle}>{t('home.vaccineMode.babyAge', { age: formatBabyAge(babyAgeDays) })}</Text>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            {nextDue ? (
              <Card variant={nextDue.status === 'overdue' ? 'danger' : 'warning'} style={styles.card}>
                <Text style={styles.cardLabel}>{t('home.vaccineMode.nextVaccine')}</Text>
                <Text style={styles.cardText}>{nextDue.age_label}</Text>
                <Text style={styles.cardSubText}>{nextDue.vaccines.join(', ')}</Text>
                <Text style={[styles.dueText, nextDue.status === 'overdue' && styles.overdueText]}>
                  {nextDue.status === 'overdue'
                    ? t('home.vaccineMode.overdue', { days: Math.abs(nextDue.daysUntilDue) })
                    : nextDue.daysUntilDue === 0
                    ? t('home.vaccineMode.dueToday')
                    : t('home.vaccineMode.dueIn', { days: nextDue.daysUntilDue })}
                </Text>
              </Card>
            ) : (
              <Card variant="success" style={styles.card}>
                <Text style={styles.cardLabel}>All Vaccines Up To Date <Ionicons name="checkmark-circle" size={13} color={colors.success} /></Text>
                <Text style={styles.cardText}>Great job! Keep up with the schedule.</Text>
              </Card>
            )}

            {upcoming.length > 0 && (
              <Card style={styles.card}>
                <Text style={styles.cardLabel}>Coming Up Next</Text>
                {upcoming.map((v) => (
                  <View key={v.id} style={styles.upcomingRow}>
                    <Text style={styles.upcomingLabel}>{v.age_label}</Text>
                    <Text style={styles.upcomingDays}>in {v.daysUntilDue} days</Text>
                  </View>
                ))}
              </Card>
            )}
          </>
        )}

        <View style={styles.quickAccess}>
          <QuickAccessButton icon={{ family: 'ionicons', name: 'chatbubble-ellipses-outline' }} label={t('home.quickAccess.askQuestion')} onPress={() => router.push('/(tabs)/ask')} />
          <QuickAccessButton icon={{ family: 'ionicons', name: 'warning-outline' }} label={t('home.quickAccess.dangerSigns')} onPress={() => setDangerOpen(true)} />
          <QuickAccessButton icon={{ family: 'ionicons', name: 'map-outline' }} label={t('home.quickAccess.findCare')} onPress={() => router.push('/(tabs)/findcare')} />
          <QuickAccessButton icon={{ family: 'material-community', name: 'needle' }} label={t('home.quickAccess.vaccines')} onPress={() => router.push('/(tabs)/vaccines')} />
        </View>

        <DangerSignsBanner open={dangerOpen} onOpenChange={setDangerOpen} />
        <View style={styles.bottomPad} />
      </ScrollView>
    </SafeArea>
  );
}

type IconSpec = { family: 'ionicons' | 'material-community'; name: string };

function QuickAccessButton({ icon, label, onPress }: { icon: IconSpec; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <TouchableOpacity style={styles.qaButton} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {icon.family === 'ionicons' ? (
        <Ionicons name={icon.name as any} size={26} color={colors.text} />
      ) : (
        <MaterialCommunityIcons name={icon.name as any} size={26} color={colors.text} />
      )}
      <Text style={styles.qaLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    scroll: { flex: 1, paddingTop: 8 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 4 },
    greeting: { fontSize: 15, color: colors.textSecondary },
    weekTitle: { fontSize: 22, fontWeight: '700', color: colors.text, paddingHorizontal: 16, marginBottom: 16 },
    setupPrompt: {
      marginHorizontal: 16, marginTop: 24, padding: 24, borderRadius: 16,
      backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
      alignItems: 'center', gap: 8,
    },
    setupPromptTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 4 },
    setupPromptBody: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 8 },
    setupPromptBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 },
    setupPromptBtnText: { color: colors.white, fontSize: 14, fontWeight: '700' },
    card: { marginHorizontal: 16, marginBottom: 12 },
    cardLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
    cardText: { fontSize: 15, color: colors.text, lineHeight: 22 },
    cardSubText: { fontSize: 13, color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
    dueText: { fontSize: 13, fontWeight: '600', color: colors.warning, marginTop: 8 },
    overdueText: { color: colors.danger },
    upcomingRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
    upcomingLabel: { fontSize: 14, color: colors.text, fontWeight: '500' },
    upcomingDays: { fontSize: 13, color: colors.textSecondary },
    quickAccess: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, marginBottom: 16, gap: 8 },
    qaButton: { flex: 1, minWidth: '45%', backgroundColor: colors.surface, borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: colors.border, minHeight: 80, justifyContent: 'center', gap: 6 },
    qaLabel: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
    bottomPad: { height: 24 },
  });
}
