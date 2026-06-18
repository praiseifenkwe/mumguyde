import React, { useState, useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert, Modal, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { useUser } from '../../hooks/useUser';
import { useBabyAge } from '../../hooks/useBabyAge';
import { useVaccineSchedule } from '../../hooks/useVaccineSchedule';
import { supabase } from '../../services/supabase';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { format } from 'date-fns';
import type { Language, VaccineScheduleEntry } from '../../types/app';
import type { VaccineWithStatus } from '../../hooks/useVaccineSchedule';

export default function VaccinesScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { profile } = useUser();
  const babyAgeDays = useBabyAge(profile?.baby_dob ?? null);
  const [refreshKey, setRefreshKey] = useState(0);
  const { schedule, loading, nextDue } = useVaccineSchedule(
    babyAgeDays,
    (profile?.language ?? 'en') as Language,
    profile?.id ?? null,
    refreshKey
  );
  const [marking, setMarking] = useState<string | null>(null);
  const [sideEffectsItem, setSideEffectsItem] = useState<VaccineWithStatus | null>(null);

  if (profile?.status === 'pregnant') {
    return (
      <SafeArea edges={['top']}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>{t('vaccines.title')}</Text>
          <Text style={styles.subtitle}>{t('vaccines.subtitle')}</Text>
        </View>
        <View style={styles.pregnantPlaceholder}>
          <MaterialCommunityIcons name="needle" size={64} color={colors.primary} style={styles.pregnantEmoji} />
          <Text style={styles.pregnantTitle}>Baby Vaccines Await</Text>
          <Text style={styles.pregnantBody}>
            This screen will show your baby's vaccination schedule after delivery. Nigeria's national
            immunisation programme begins at birth with BCG, OPV, and the Hepatitis B birth dose —
            all free at government health centres.
          </Text>
          <View style={styles.freeBanner}>
            <Text style={styles.freeText}><Ionicons name="checkmark-circle" size={13} color={colors.success} /> {t('vaccines.allFree')}</Text>
          </View>
        </View>
      </SafeArea>
    );
  }

  async function markGiven(vaccine: VaccineWithStatus) {
    if (!profile) return;
    Alert.alert(
      'Mark as Given',
      `Mark ${vaccine.age_label} vaccines as administered today?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setMarking(vaccine.age_label);
            await supabase.from('vaccine_history').insert({
              user_id: profile.id,
              age_label: vaccine.age_label,
              administered_at: format(new Date(), 'yyyy-MM-dd'),
            });
            setMarking(null);
            setRefreshKey((k) => k + 1);
          },
        },
      ]
    );
  }

  const statusColors: Record<string, string> = {
    completed: colors.success,
    due: colors.warning,
    overdue: colors.danger,
    upcoming: colors.textLight,
  };

  return (
    <SafeArea edges={['top']}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>{t('vaccines.title')}</Text>
        <Text style={styles.subtitle}>{t('vaccines.subtitle')}</Text>
        <View style={styles.freeBanner}>
          <Text style={styles.freeText}><Ionicons name="checkmark-circle" size={13} color={colors.success} /> {t('vaccines.allFree')}</Text>
        </View>
      </View>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={schedule}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={[styles.vaccineCard, { borderLeftColor: statusColors[item.status] }]}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <Text style={styles.ageLabel}>{item.age_label}</Text>
                  <Text style={[styles.statusText, { color: statusColors[item.status] }]}>
                    {item.status === 'completed' ? (
                      <><Ionicons name="checkmark-circle" size={12} color={statusColors[item.status]} /> {`${t('vaccines.given')} ${item.administeredAt ? `on ${item.administeredAt}` : ''}`}</>
                    ) : item.status === 'due' ? (
                      <><Ionicons name="flash" size={12} color={statusColors[item.status]} /> {t('vaccines.due')}</>
                    ) : item.status === 'overdue' ? (
                      <><Ionicons name="warning" size={12} color={statusColors[item.status]} /> Overdue</>
                    ) : (
                      <><Ionicons name="time-outline" size={12} color={statusColors[item.status]} /> {t('vaccines.upcoming')}</>
                    )}
                  </Text>
                </View>
                {(item.status === 'due' || item.status === 'overdue') && (
                  <TouchableOpacity
                    style={[styles.markBtn, marking === item.age_label && styles.markBtnLoading]}
                    onPress={() => markGiven(item)}
                    disabled={marking === item.age_label}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('vaccines.markGiven')} ${item.age_label}`}
                  >
                    <Text style={styles.markBtnText}>{t('vaccines.markGiven')}</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.vaccineList}>
                {item.vaccines.map((v) => (
                  <Text key={v} style={styles.vaccineName}>• {v}</Text>
                ))}
              </View>

              {item.diseases_prevented && (
                <Text style={styles.diseases}>
                  Prevents: {item.diseases_prevented.join(', ')}
                </Text>
              )}

              {item.is_free && <Text style={styles.freeTag}><Ionicons name="checkmark-circle" size={11} color={colors.success} /> Free at government facilities</Text>}

              {/* Side Effects Button — always visible */}
              <TouchableOpacity
                style={styles.sideEffectsBtn}
                onPress={() => setSideEffectsItem(item)}
                accessibilityRole="button"
                accessibilityLabel={`View side effects for ${item.age_label} vaccines`}
              >
                <Text style={styles.sideEffectsBtnText}><Ionicons name="information-circle-outline" size={13} color={colors.primary} /> Side effects &amp; when to seek care</Text>
              </TouchableOpacity>
            </View>
          )}
          ListFooterComponent={
            <View style={styles.catchUp}>
              <Text style={styles.catchUpTitle}><Ionicons name="bulb-outline" size={14} color={colors.text} /> {t('vaccines.catchUp.title')}</Text>
              <Text style={styles.catchUpText}>{t('vaccines.catchUp.body')}</Text>
            </View>
          }
        />
      )}

      {/* ─── Side Effects Modal ───────────────────────────────────────────────── */}
      <Modal
        visible={!!sideEffectsItem}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSideEffectsItem(null)}
      >
        {sideEffectsItem && (
          <SafeArea scrollable>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <Text style={styles.modalTitle}>{sideEffectsItem.age_label}</Text>
                <Text style={styles.modalSubtitle}>Side Effects &amp; Safety</Text>
              </View>
              <TouchableOpacity
                onPress={() => setSideEffectsItem(null)}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Text style={styles.closeBtn}>Close</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Vaccines list */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Vaccines given at this visit</Text>
                {sideEffectsItem.vaccines.map((v) => (
                  <Text key={v} style={styles.modalBullet}>• {v}</Text>
                ))}
              </View>

              {/* Side effects */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}><MaterialCommunityIcons name="bandage" size={14} color={colors.text} /> Expected side effects</Text>
                <View style={styles.infoBox}>
                  <Text style={styles.infoBoxText}>
                    {sideEffectsItem.side_effects ?? 'Side effect information not available.'}
                  </Text>
                </View>
                <Text style={styles.reassurance}>
                  Most side effects are mild and last 1–2 days. They are signs that your baby's immune system is building protection.
                </Text>
              </View>

              {/* When to seek care */}
              <View style={styles.modalSection}>
                <View style={styles.seekCareHeader}>
                  <Text style={styles.seekCareTitle}><Ionicons name="warning" size={14} color={colors.danger} /> When to go to the clinic</Text>
                </View>
                <View style={styles.seekCareBox}>
                  <Text style={styles.seekCareText}>
                    {sideEffectsItem.when_to_seek_care ?? 'Seek care if your baby seems very unwell or has a high fever.'}
                  </Text>
                </View>
              </View>

              {/* General advice */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}><Ionicons name="bulb-outline" size={14} color={colors.text} /> After the visit</Text>
                <Text style={styles.modalBullet}>• Keep your baby's immunisation card safe</Text>
                <Text style={styles.modalBullet}>• You can give paracetamol (correct dose for weight) if baby has fever or seems uncomfortable — ask your nurse for the right dose</Text>
                <Text style={styles.modalBullet}>• Breastfeed more frequently — it comforts baby and helps immune response</Text>
                <Text style={styles.modalBullet}>• Do NOT apply anything to the injection site — no shea butter, herbs, or ointments</Text>
                <Text style={styles.modalBullet}>• Bring baby back on time for the next scheduled vaccine</Text>
              </View>

              <TouchableOpacity
                style={styles.doneBtn}
                onPress={() => setSideEffectsItem(null)}
                accessibilityRole="button"
              >
                <Text style={styles.doneBtnText}>Got it</Text>
              </TouchableOpacity>
            </View>
          </SafeArea>
        )}
      </Modal>
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    headerContainer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text },
    subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
    freeBanner: { backgroundColor: colors.successLight, borderRadius: 8, padding: 10, marginTop: 10 },
    freeText: { fontSize: 13, color: colors.success, fontWeight: '600' },
    list: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
    vaccineCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      borderLeftWidth: 4,
    },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    cardHeaderLeft: { flex: 1 },
    ageLabel: { fontSize: 16, fontWeight: '700', color: colors.text },
    statusText: { fontSize: 12, fontWeight: '600', marginTop: 2 },
    markBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, minHeight: 32, marginLeft: 8 },
    markBtnLoading: { opacity: 0.5 },
    markBtnText: { color: colors.white, fontSize: 12, fontWeight: '700' },
    vaccineList: { marginBottom: 6, gap: 2 },
    vaccineName: { fontSize: 14, color: colors.text, lineHeight: 20 },
    diseases: { fontSize: 12, color: colors.textSecondary, marginTop: 4, fontStyle: 'italic' },
    freeTag: { fontSize: 11, color: colors.success, marginTop: 6, fontWeight: '500' },
    sideEffectsBtn: { marginTop: 10, borderTopWidth: 1, borderTopColor: colors.borderLight, paddingTop: 10 },
    sideEffectsBtnText: { fontSize: 13, color: colors.primary, fontWeight: '600' },
    pregnantPlaceholder: { flex: 1, paddingHorizontal: 24, paddingTop: 40, alignItems: 'center' },
    pregnantEmoji: { fontSize: 64, marginBottom: 16 },
    pregnantTitle: { fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: 12 },
    pregnantBody: { fontSize: 15, color: colors.textSecondary, textAlign: 'center', lineHeight: 24, marginBottom: 20 },
    catchUp: { backgroundColor: colors.borderLight, borderRadius: 12, padding: 16, marginTop: 8 },
    catchUpTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 6 },
    catchUpText: { fontSize: 13, color: colors.textSecondary, lineHeight: 20 },

    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
    modalHeaderLeft: { flex: 1 },
    modalTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
    modalSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
    closeBtn: { fontSize: 16, color: colors.primary, fontWeight: '600', marginLeft: 12 },
    modalBody: { padding: 16, gap: 20 },
    modalSection: { gap: 8 },
    modalSectionTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    modalBullet: { fontSize: 13, color: colors.textSecondary, lineHeight: 20 },
    infoBox: { backgroundColor: colors.borderLight, borderRadius: 10, padding: 14 },
    infoBoxText: { fontSize: 13, color: colors.text, lineHeight: 20 },
    reassurance: { fontSize: 12, color: colors.textSecondary, lineHeight: 18, fontStyle: 'italic' },
    seekCareHeader: { flexDirection: 'row', alignItems: 'center' },
    seekCareTitle: { fontSize: 14, fontWeight: '700', color: colors.danger },
    seekCareBox: { backgroundColor: '#FEE2E2', borderRadius: 10, padding: 14, borderLeftWidth: 3, borderLeftColor: colors.danger },
    seekCareText: { fontSize: 13, color: '#991B1B', lineHeight: 20 },
    doneBtn: { backgroundColor: colors.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 4 },
    doneBtnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  });
}
