import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Modal, ActivityIndicator, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { MenuButton } from '../../components/navigation/MenuButton';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { useUser } from '../../hooks/useUser';
import { usePregnancyWeek } from '../../hooks/usePregnancyWeek';
import { useBabyAge } from '../../hooks/useBabyAge';
import { useAntenatalSchedule } from '../../hooks/useAntenatalSchedule';
import { useVaccineSchedule } from '../../hooks/useVaccineSchedule';
import { useHealthContent } from '../../hooks/useHealthContent';
import { useBabyMilestones } from '../../hooks/useBabyMilestones';
import { usePostnatalSchedule } from '../../hooks/usePostnatalSchedule';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import type { Language, HealthContent } from '../../types/app';

const EPDS_QUESTIONS = [
  'I have been able to laugh and see the funny side of things',
  'I have looked forward with enjoyment to things',
  'I have blamed myself unnecessarily when things went wrong',
  'I have been anxious or worried for no good reason',
  'I have felt scared or panicky for no very good reason',
  'Things have been getting on top of me',
  'I have been so unhappy that I have had difficulty sleeping',
  'I have felt sad or miserable',
  'I have been so unhappy that I have been crying',
  'The thought of harming myself has occurred to me',
];

type IconSpec = { family: 'ionicons' | 'material-community'; name: string };

function SectionIcon({ icon, size = 15, color }: { icon: IconSpec; size?: number; color?: string }) {
  const { colors } = useTheme();
  const resolvedColor = color ?? colors.text;
  return icon.family === 'ionicons' ? (
    <Ionicons name={icon.name as any} size={size} color={resolvedColor} />
  ) : (
    <MaterialCommunityIcons name={icon.name as any} size={size} color={resolvedColor} />
  );
}

function ExpandableContent({ item }: { item: HealthContent }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [expanded, setExpanded] = useState(false);
  return (
    <TouchableOpacity
      style={styles.contentCard}
      onPress={() => setExpanded(!expanded)}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={item.title}
    >
      <View style={styles.contentCardHeader}>
        <Text style={styles.contentCardTitle}>{item.title}</Text>
        <Text style={styles.contentCardChevron}>{expanded ? '▲' : '▼'}</Text>
      </View>
      {expanded && <Text style={styles.contentCardBody}>{item.body}</Text>}
    </TouchableOpacity>
  );
}

function HealthSection({
  category, language, title, icon,
}: {
  category: Parameters<typeof useHealthContent>[0];
  language: Language;
  title: string;
  icon: IconSpec;
}) {
  const { colors } = useTheme();
  const { items, loading } = useHealthContent(category, language);
  if (loading) return <ActivityIndicator color={colors.primary} style={{ marginVertical: 8 }} />;
  if (!items.length) return null;
  return (
    <Section title={title} icon={icon}>
      {items.map((item) => <ExpandableContent key={item.id} item={item} />)}
    </Section>
  );
}

export default function JourneyScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useTranslation();
  const { profile } = useUser();
  const week = usePregnancyWeek(profile?.due_date ?? null);
  const babyAgeDays = useBabyAge(profile?.baby_dob ?? null);
  const babyAgeMonths = babyAgeDays !== null ? Math.floor(babyAgeDays / 30.44) : null;
  const lang = (profile?.language ?? 'en') as Language;

  const { contacts } = useAntenatalSchedule(lang, week);
  const { schedule: vaccineSchedule } = useVaccineSchedule(babyAgeDays, lang, profile?.id ?? null);
  const { milestones, getMilestoneForAge, loading: milestonesLoading } = useBabyMilestones(lang);
  const {
    schedule: postnatalSchedule,
    loading: postnatalLoading,
    markAttended,
    isVisitAttended,
    getAttendedDate,
  } = usePostnatalSchedule(lang, profile?.id ?? null);

  const [showEPDS, setShowEPDS] = useState(false);
  const [epdsAnswers, setEpdsAnswers] = useState<number[]>(new Array(10).fill(-1));
  const [epdsResult, setEpdsResult] = useState<number | null>(null);
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);

  if (!profile) return <LoadingSpinner />;

  const currentMilestone = babyAgeMonths !== null ? getMilestoneForAge(babyAgeMonths) : null;
  const isDelivered = profile.status === 'delivered';

  function submitEPDS() {
    const score = epdsAnswers.reduce((sum, v) => sum + (v >= 0 ? v : 0), 0);
    setEpdsResult(score);
  }

  async function handleMarkAttended(visitNumber: number) {
    Alert.alert(
      'Mark Visit Attended',
      `Record that you attended postnatal visit ${visitNumber} today?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, I attended',
          onPress: async () => {
            try {
              await markAttended(visitNumber);
            } catch {
              Alert.alert('Error', 'Could not save attendance. Please try again.');
            }
          },
        },
      ]
    );
  }

  return (
    <SafeArea edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MenuButton />
          <Text style={styles.title}>{t('journey.title')}</Text>
        </View>

        {/* ─── PREGNANT: Antenatal Timeline ─────────────────────────────────── */}
        {!isDelivered && contacts.length > 0 && (
          <Section title={t('journey.sections.antenatal')} icon={{ family: 'ionicons', name: 'medkit-outline' }}>
            {contacts.map((c) => {
              const isPast = c.gestational_week < week;
              return (
                <View key={c.id} style={[styles.timelineItem, isPast && styles.timelineItemPast]}>
                  <View style={[styles.dot, isPast && styles.dotPast]} />
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineLabel}>Contact {c.contact_number} — Week {c.gestational_week}</Text>
                    <Text style={styles.timelineText}>{c.what_happens}</Text>
                    {c.tests_due && <Text style={styles.timelineDetail}>Tests: {c.tests_due}</Text>}
                    {isPast && (
                      <Text style={styles.timelineComplete}>
                        <Ionicons name="checkmark-circle" size={11} color={colors.success} /> Completed
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </Section>
        )}

        {/* ─── PREGNANT: Labour & Delivery Guide ───────────────────────────── */}
        {!isDelivered && (
          <HealthSection category="labour" language={lang} title="Labour & Delivery" icon={{ family: 'ionicons', name: 'star-outline' }} />
        )}

        {/* ─── DELIVERED: Postnatal Visits ──────────────────────────────────── */}
        {isDelivered && (
          <Section title="Postnatal Visits" icon={{ family: 'ionicons', name: 'medkit-outline' }}>
            {postnatalLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              postnatalSchedule.map((visit) => {
                const attended = isVisitAttended(visit.visit_number);
                const attendedDate = getAttendedDate(visit.visit_number);
                return (
                  <View key={visit.id} style={styles.visitCard}>
                    <View style={styles.visitHeader}>
                      <View style={styles.visitLeft}>
                        <Text style={styles.visitLabel}>Visit {visit.visit_number}</Text>
                        <Text style={styles.visitTiming}>{visit.timing}</Text>
                      </View>
                      {attended ? (
                        <View style={styles.attendedBadge}>
                          <Text style={styles.attendedBadgeText}>
                            <Ionicons name="checkmark-circle" size={11} color={colors.success} /> Attended{attendedDate ? `\n${attendedDate}` : ''}
                          </Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.markBtn}
                          onPress={() => handleMarkAttended(visit.visit_number)}
                          accessibilityRole="button"
                          accessibilityLabel={`Mark visit ${visit.visit_number} as attended`}
                        >
                          <Text style={styles.markBtnText}>Mark Attended</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <Text style={styles.visitText}>{visit.what_happens}</Text>
                    {visit.checks_done && (
                      <Text style={styles.visitChecks}>Checks: {visit.checks_done}</Text>
                    )}
                    {!attended && (
                      <View style={styles.missedWarning}>
                        <Text style={styles.missedWarningText}>
                          <Ionicons name="warning" size={12} color={colors.warning} /> Do not miss this visit — it is critical for you and your baby.
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </Section>
        )}

        {/* ─── DELIVERED: Baby Milestones ───────────────────────────────────── */}
        {isDelivered && babyAgeMonths !== null && (
          <Section title="Baby Milestones" icon={{ family: 'material-community', name: 'baby-face-outline' }}>
            {milestonesLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : currentMilestone ? (
              <>
                <View style={styles.milestoneAgeTag}>
                  <Text style={styles.milestoneAgeText}>
                    {babyAgeMonths < 1 ? 'Under 1 month' : `~${babyAgeMonths} month${babyAgeMonths !== 1 ? 's' : ''} old`}
                  </Text>
                </View>

                <MilestoneRow icon={{ family: 'material-community', name: 'run' }} label="Motor Skills" text={currentMilestone.motor_skills} />
                <MilestoneRow icon={{ family: 'ionicons', name: 'happy-outline' }} label="Social" text={currentMilestone.social_skills} />
                <MilestoneRow icon={{ family: 'ionicons', name: 'chatbubble-outline' }} label="Communication" text={currentMilestone.communication} />
                <MilestoneRow icon={{ family: 'ionicons', name: 'checkmark-circle-outline' }} label="What you can do" text={currentMilestone.what_to_do} />

                {currentMilestone.red_flags && (
                  <View style={styles.redFlagBox}>
                    <Text style={styles.redFlagTitle}>
                      <Ionicons name="flag" size={13} color={colors.danger} /> See your doctor if:
                    </Text>
                    <Text style={styles.redFlagText}>{currentMilestone.red_flags}</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.allMilestonesBtn}
                  onPress={() => setShowMilestoneModal(true)}
                  accessibilityRole="button"
                >
                  <Text style={styles.allMilestonesBtnText}>See All Milestones (0–18 months)</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles.emptyText}>Milestone data not available for this age.</Text>
            )}
          </Section>
        )}

        {/* ─── Breastfeeding Guide (all delivered users) ─────────────────────── */}
        {isDelivered && (
          <HealthSection category="breastfeeding" language={lang} title="Breastfeeding" icon={{ family: 'material-community', name: 'baby-bottle-outline' }} />
        )}

        {/* ─── Newborn Care ──────────────────────────────────────────────────── */}
        {isDelivered && (
          <HealthSection category="newborn_care" language={lang} title="Newborn Care" icon={{ family: 'material-community', name: 'baby-face-outline' }} />
        )}

        {/* ─── Complementary Feeding ──────────────────────────────────────────── */}
        {isDelivered && babyAgeMonths !== null && babyAgeMonths >= 5 && (
          <HealthSection category="complementary_feeding" language={lang} title="Starting Solid Foods" icon={{ family: 'ionicons', name: 'restaurant-outline' }} />
        )}

        {/* ─── PREGNANT: Malaria Prevention ─────────────────────────────────── */}
        {!isDelivered && (
          <HealthSection category="malaria_prevention" language={lang} title="Malaria Prevention in Pregnancy" icon={{ family: 'ionicons', name: 'shield-outline' }} />
        )}

        {/* ─── PREGNANT: Nutrition Guide ─────────────────────────────────────── */}
        {!isDelivered && (
          <HealthSection category="nutrition" language={lang} title="Pregnancy Nutrition Guide" icon={{ family: 'ionicons', name: 'nutrition-outline' }} />
        )}

        {/* ─── PREGNANT: Birth Preparedness (from week 28) ──────────────────── */}
        {!isDelivered && week >= 28 && (
          <BirthPreparednessSection language={lang} userId={profile.id} />
        )}

        {/* ─── Postpartum Recovery ────────────────────────────────────────────── */}
        {isDelivered && (
          <HealthSection category="postpartum_recovery" language={lang} title={t('journey.sections.postpartum')} icon={{ family: 'ionicons', name: 'fitness-outline' }} />
        )}
        <Section title={t('postpartum.epds.title')} icon={{ family: 'ionicons', name: 'heart' }}>
          <TouchableOpacity
            style={styles.epdsButton}
            onPress={() => setShowEPDS(true)}
            accessibilityRole="button"
            accessibilityLabel="Check your wellbeing with the Edinburgh Postnatal Depression Scale"
          >
            <Text style={styles.epdsButtonText}>
              <Ionicons name="heart" size={15} color={colors.primary} /> {t('postpartum.epds.title')}
            </Text>
            <Text style={styles.epdsButtonSubText}>{t('postpartum.epds.subtitle')}</Text>
          </TouchableOpacity>
        </Section>

        {/* ─── Family Planning ────────────────────────────────────────────────── */}
        {isDelivered && (
          <HealthSection category="family_planning" language={lang} title="Family Planning After Birth" icon={{ family: 'material-community', name: 'human-male-female-child' }} />
        )}

        {/* ─── Traditional Practices ──────────────────────────────────────────── */}
        {isDelivered && (
          <HealthSection category="traditional_practices" language={lang} title="Traditional Practices: What's Safe" icon={{ family: 'ionicons', name: 'book-outline' }} />
        )}

        {/* ─── Vaccination Timeline (delivered users only) ────────────────────── */}
        {isDelivered && vaccineSchedule.length > 0 && (
          <Section title={t('journey.sections.vaccinations')} icon={{ family: 'material-community', name: 'needle' }}>
            {vaccineSchedule.map((v) => (
              <View key={v.id} style={[styles.timelineItem, v.status === 'completed' && styles.timelineItemPast]}>
                <View style={[
                  styles.dot,
                  v.status === 'completed' && styles.dotPast,
                  v.status === 'due' && styles.dotDue,
                  v.status === 'overdue' && styles.dotOverdue,
                ]} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>{v.age_label}</Text>
                  <Text style={styles.timelineText}>{v.vaccines.join(', ')}</Text>
                  <Text style={[
                    styles.timelineStatus,
                    v.status === 'completed' && { color: colors.success },
                    v.status === 'due' && { color: colors.warning },
                    v.status === 'overdue' && { color: colors.danger },
                  ]}>
                    {v.status === 'completed' ? (
                      <><Ionicons name="checkmark-circle" size={12} color={colors.success} /> {`Given${v.administeredAt ? ` on ${v.administeredAt}` : ''}`}</>
                    ) : v.status === 'due' ? (
                      <><Ionicons name="flash" size={12} color={colors.warning} /> Due now</>
                    ) : v.status === 'overdue' ? (
                      <><Ionicons name="warning" size={12} color={colors.danger} /> Overdue</>
                    ) : (
                      `Upcoming (in ${v.daysUntilDue} days)`
                    )}
                  </Text>
                </View>
              </View>
            ))}
          </Section>
        )}

        {/* Legal footer */}
        <View style={styles.legalFooter}>
          <TouchableOpacity
            onPress={() => router.push('/privacy')}
            accessibilityRole="link"
            accessibilityLabel="View Privacy Policy"
          >
            <Text style={styles.legalLink}>Privacy Policy &amp; Data Deletion</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.bottomPad} />
      </ScrollView>

      {/* ─── EPDS Modal ──────────────────────────────────────────────────────── */}
      <Modal visible={showEPDS} animationType="slide" presentationStyle="pageSheet">
        <SafeArea scrollable>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('postpartum.epds.title')}</Text>
            <TouchableOpacity
              onPress={() => { setShowEPDS(false); setEpdsResult(null); setEpdsAnswers(new Array(10).fill(-1)); }}
              accessibilityRole="button"
            >
              <Text style={styles.closeBtn}>{t('common.close')}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.epdsDisclaimer}>{t('postpartum.epds.disclaimer')}</Text>
          {epdsResult === null ? (
            <>
              <Text style={styles.epdsInstruction}>How have you felt in the past 7 days? (0 = never, 3 = most of the time)</Text>
              {EPDS_QUESTIONS.map((q, i) => (
                <View key={i} style={styles.epdsQuestion}>
                  <Text style={styles.epdsQuestionText}>{i + 1}. {q}</Text>
                  <View style={styles.epdsOptions}>
                    {[0, 1, 2, 3].map((score) => (
                      <TouchableOpacity
                        key={score}
                        style={[styles.epdsOption, epdsAnswers[i] === score && styles.epdsOptionSelected]}
                        onPress={() => {
                          const next = [...epdsAnswers];
                          next[i] = score;
                          setEpdsAnswers(next);
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: epdsAnswers[i] === score }}
                      >
                        <Text style={[styles.epdsOptionText, epdsAnswers[i] === score && styles.epdsOptionTextSelected]}>{score}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}
              <TouchableOpacity
                style={[styles.submitBtn, epdsAnswers.some((v) => v < 0) && styles.submitBtnDisabled]}
                onPress={submitEPDS}
                disabled={epdsAnswers.some((v) => v < 0)}
                accessibilityRole="button"
              >
                <Text style={styles.submitBtnText}>See My Result</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.epdsResult}>
              <Text style={styles.epdsScore}>Your score: {epdsResult}/30</Text>
              <Text style={styles.epdsResultText}>
                {epdsResult >= 13 ? t('postpartum.epds.scoreHigh') : t('postpartum.epds.scoreLow')}
              </Text>
              {epdsResult >= 13 && (
                <View style={styles.helpline}>
                  <Text style={styles.helplineText}>{t('postpartum.epds.helpline')}</Text>
                </View>
              )}
            </View>
          )}
        </SafeArea>
      </Modal>

      {/* ─── All Milestones Modal ─────────────────────────────────────────────── */}
      <Modal visible={showMilestoneModal} animationType="slide" presentationStyle="pageSheet">
        <SafeArea scrollable>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Baby Milestones (0–18 months)</Text>
            <TouchableOpacity onPress={() => setShowMilestoneModal(false)} accessibilityRole="button">
              <Text style={styles.closeBtn}>Close</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.epdsDisclaimer}>
            Every baby develops at their own pace. These are guides, not strict deadlines.
            If you have concerns, speak to your health worker.
          </Text>
          {milestones.map((m) => (
            <View key={m.id} style={styles.allMilestoneCard}>
              <Text style={styles.allMilestoneAge}>{m.age_in_months} month{m.age_in_months !== 1 ? 's' : ''}</Text>
              <MilestoneRow icon={{ family: 'material-community', name: 'run' }} label="Motor" text={m.motor_skills} />
              <MilestoneRow icon={{ family: 'ionicons', name: 'happy-outline' }} label="Social" text={m.social_skills} />
              <MilestoneRow icon={{ family: 'ionicons', name: 'chatbubble-outline' }} label="Communication" text={m.communication} />
              <MilestoneRow icon={{ family: 'ionicons', name: 'checkmark-circle-outline' }} label="What to do" text={m.what_to_do} />
              {m.red_flags && (
                <View style={[styles.redFlagBox, { marginTop: 4 }]}>
                  <Text style={styles.redFlagTitle}>
                    <Ionicons name="flag" size={13} color={colors.danger} /> See doctor if:
                  </Text>
                  <Text style={styles.redFlagText}>{m.red_flags}</Text>
                </View>
              )}
            </View>
          ))}
        </SafeArea>
      </Modal>
    </SafeArea>
  );
}

function BirthPreparednessSection({ language, userId }: { language: Language; userId: string }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { items, loading } = useHealthContent('birth_preparedness', language);
  const storageKey = `birth_prep_ticked_${userId}`;
  const [ticked, setTicked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    AsyncStorage.getItem(storageKey).then((raw) => {
      if (raw) setTicked(JSON.parse(raw));
    });
  }, [storageKey]);

  const toggle = useCallback(async (id: string) => {
    setTicked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      AsyncStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }, [storageKey]);

  const doneCount = Object.values(ticked).filter(Boolean).length;
  const totalCount = items.length;

  if (loading) return <ActivityIndicator color={colors.primary} style={{ marginVertical: 8 }} />;
  if (!items.length) return null;

  return (
    <Section title="Birth Preparedness Checklist" icon={{ family: 'ionicons', name: 'checkbox-outline' }}>
      <View style={styles.prepProgress}>
        <View style={[styles.prepProgressBar, { width: `${totalCount > 0 ? (doneCount / totalCount) * 100 : 0}%` }]} />
      </View>
      <Text style={styles.prepProgressText}>{doneCount} of {totalCount} items ready</Text>
      {items.map((item) => {
        const key = `${item.subcategory}`;
        const done = !!ticked[key];
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.checklistItem, done && styles.checklistItemDone]}
            onPress={() => toggle(key)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            accessibilityLabel={item.title}
          >
            <View style={[styles.checkbox, done && styles.checkboxDone]}>
              {done && <Ionicons name="checkmark" size={14} color={colors.white} />}
            </View>
            <View style={styles.checklistContent}>
              <Text style={[styles.checklistTitle, done && styles.checklistTitleDone]}>{item.title}</Text>
              <Text style={styles.checklistBody} numberOfLines={done ? 0 : 2}>{item.body}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </Section>
  );
}

function MilestoneRow({ icon, label, text }: { icon: IconSpec; label: string; text: string }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.milestoneRow}>
      <View style={styles.milestoneRowIcon}>
        <SectionIcon icon={icon} size={18} color={colors.textSecondary} />
      </View>
      <View style={styles.milestoneRowContent}>
        <Text style={styles.milestoneRowLabel}>{label}</Text>
        <Text style={styles.milestoneRowText}>{text}</Text>
      </View>
    </View>
  );
}

function Section({ title, icon, children }: { title: string; icon: IconSpec; children: React.ReactNode }) {
  const { colors } = useTheme();
  const sectionStyles = useMemo(() => createSectionStyles(colors), [colors]);
  return (
    <View style={sectionStyles.container}>
      {title ? (
        <View style={sectionStyles.headerRow}>
          <SectionIcon icon={icon} size={16} color={colors.text} />
          <Text style={sectionStyles.header}>{title}</Text>
        </View>
      ) : null}
      <View style={sectionStyles.body}>{children}</View>
    </View>
  );
}

function createSectionStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { marginBottom: 24 },
    headerRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingHorizontal: 16, marginBottom: 8, paddingVertical: 6, backgroundColor: colors.borderLight,
    },
    header: { fontSize: 16, fontWeight: '700', color: colors.text },
    body: { paddingHorizontal: 16, paddingTop: 8 },
  });
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 16 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text },

    timelineItem: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    timelineItemPast: { opacity: 0.7 },
    dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.textLight, marginTop: 3, flexShrink: 0 },
    dotPast: { backgroundColor: colors.success },
    dotDue: { backgroundColor: colors.warning },
    dotOverdue: { backgroundColor: colors.danger },
    timelineContent: { flex: 1 },
    timelineLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
    timelineText: { fontSize: 13, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
    timelineDetail: { fontSize: 12, color: colors.textLight, marginTop: 4, fontStyle: 'italic' },
    timelineComplete: { fontSize: 11, color: colors.success, marginTop: 4, fontWeight: '600' },
    timelineStatus: { fontSize: 12, fontWeight: '600', marginTop: 4 },

    contentCard: { backgroundColor: colors.white, borderRadius: 10, borderWidth: 1, borderColor: colors.border, marginBottom: 8, overflow: 'hidden' },
    contentCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
    contentCardTitle: { fontSize: 14, fontWeight: '600', color: colors.text, flex: 1 },
    contentCardChevron: { fontSize: 11, color: colors.textLight, marginLeft: 8 },
    contentCardBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 20, paddingHorizontal: 14, paddingBottom: 14 },

    visitCard: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
    visitHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    visitLeft: { flex: 1 },
    visitLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
    visitTiming: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    attendedBadge: { backgroundColor: colors.successLight, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center' },
    attendedBadgeText: { fontSize: 11, color: colors.success, fontWeight: '700', textAlign: 'center' },
    markBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
    markBtnText: { color: colors.white, fontSize: 12, fontWeight: '700' },
    visitText: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
    visitChecks: { fontSize: 12, color: colors.textLight, marginTop: 6, fontStyle: 'italic', lineHeight: 17 },
    missedWarning: { backgroundColor: colors.warningLight, borderRadius: 6, padding: 8, marginTop: 8 },
    missedWarningText: { fontSize: 12, color: colors.text, lineHeight: 17 },

    milestoneAgeTag: { backgroundColor: colors.primary, borderRadius: 20, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, marginBottom: 12 },
    milestoneAgeText: { fontSize: 13, color: colors.white, fontWeight: '700' },
    milestoneRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
    milestoneRowIcon: { width: 28, alignItems: 'center', justifyContent: 'center' },
    milestoneRowContent: { flex: 1 },
    milestoneRowLabel: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
    milestoneRowText: { fontSize: 13, color: colors.text, lineHeight: 18, marginTop: 2 },
    redFlagBox: { backgroundColor: colors.dangerLight, borderRadius: 8, padding: 12, borderLeftWidth: 3, borderLeftColor: colors.danger },
    redFlagTitle: { fontSize: 13, fontWeight: '700', color: colors.danger, marginBottom: 4 },
    redFlagText: { fontSize: 12, color: colors.text, lineHeight: 18 },
    allMilestonesBtn: { backgroundColor: colors.borderLight, borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 8 },
    allMilestonesBtnText: { fontSize: 13, color: colors.primary, fontWeight: '600' },
    emptyText: { fontSize: 13, color: colors.textLight, fontStyle: 'italic' },

    allMilestoneCard: { borderBottomWidth: 1, borderBottomColor: colors.borderLight, paddingVertical: 16, paddingHorizontal: 16 },
    allMilestoneAge: { fontSize: 16, fontWeight: '700', color: colors.primary, marginBottom: 10 },

    prepProgress: { height: 6, backgroundColor: colors.borderLight, borderRadius: 3, marginBottom: 6, overflow: 'hidden' },
    prepProgressBar: { height: 6, backgroundColor: colors.success, borderRadius: 3 },
    prepProgressText: { fontSize: 12, color: colors.textSecondary, marginBottom: 12 },
    checklistItem: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight, alignItems: 'flex-start' },
    checklistItemDone: { opacity: 0.65 },
    checkbox: { width: 24, height: 24, borderRadius: 4, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 },
    checkboxDone: { backgroundColor: colors.success, borderColor: colors.success },
    checklistContent: { flex: 1 },
    checklistTitle: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 3 },
    checklistTitleDone: { textDecorationLine: 'line-through', color: colors.textSecondary },
    checklistBody: { fontSize: 12, color: colors.textSecondary, lineHeight: 17 },

    epdsButton: { backgroundColor: colors.primaryLight, borderRadius: 12, padding: 16, borderWidth: 1.5, borderColor: colors.primary },
    epdsButtonText: { fontSize: 15, fontWeight: '700', color: colors.primary },
    epdsButtonSubText: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },

    legalFooter: { alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderTopColor: colors.borderLight, marginHorizontal: 16 },
    legalLink: { fontSize: 13, color: colors.primary, textDecorationLine: 'underline' },
    bottomPad: { height: 32 },

    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
    modalTitle: { fontSize: 20, fontWeight: '700', color: colors.text, flex: 1 },
    closeBtn: { fontSize: 16, color: colors.primary, fontWeight: '600' },
    epdsDisclaimer: { backgroundColor: colors.borderLight, padding: 12, fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
    epdsInstruction: { paddingHorizontal: 16, paddingTop: 12, fontSize: 13, color: colors.textSecondary },
    epdsQuestion: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
    epdsQuestionText: { fontSize: 14, color: colors.text, lineHeight: 20, marginBottom: 10 },
    epdsOptions: { flexDirection: 'row', gap: 8 },
    epdsOption: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    epdsOptionSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    epdsOptionText: { fontSize: 16, fontWeight: '600', color: colors.textSecondary },
    epdsOptionTextSelected: { color: colors.primary },
    submitBtn: { backgroundColor: colors.primary, margin: 16, borderRadius: 12, padding: 16, alignItems: 'center', minHeight: 52 },
    submitBtnDisabled: { opacity: 0.4 },
    submitBtnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
    epdsResult: { padding: 24, alignItems: 'center', gap: 16 },
    epdsScore: { fontSize: 32, fontWeight: '800', color: colors.primary },
    epdsResultText: { fontSize: 15, color: colors.text, textAlign: 'center', lineHeight: 24 },
    helpline: { backgroundColor: colors.successLight, borderRadius: 12, padding: 14, width: '100%' },
    helplineText: { fontSize: 13, color: colors.success, textAlign: 'center', lineHeight: 20 },
  });
}
