import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { SafeArea } from '../ui/SafeArea';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { useDangerSigns } from '../../hooks/useDangerSigns';
import { useUserStore } from '../../store/userStore';

export function DangerSignsBanner({
  open: controlledOpen,
  onOpenChange,
}: {
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
} = {}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [internalOpen, setInternalOpen] = useState(false);
  const expanded = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setExpanded = (v: boolean) => {
    if (onOpenChange) onOpenChange(v);
    else setInternalOpen(v);
  };
  const profile = useUserStore((s) => s.profile);
  const { signs } = useDangerSigns(profile?.language ?? 'en');

  const pregnancySigns = signs.filter((s) => s.category === 'pregnancy');
  const postpartumSigns = signs.filter((s) => s.category === 'postpartum');
  const newbornSigns = signs.filter((s) => s.category === 'newborn');
  const labourSigns = signs.filter((s) => s.category === 'labour');

  return (
    <>
      <TouchableOpacity
        style={styles.banner}
        onPress={() => setExpanded(true)}
        accessibilityRole="button"
        accessibilityLabel={t('dangerSigns.title')}
        accessibilityHint="Opens danger signs guide"
      >
        <Ionicons name="warning" size={24} color={colors.danger} style={styles.bannerEmoji} />
        <View style={styles.bannerText}>
          <Text style={styles.bannerTitle}>{t('dangerSigns.title')}</Text>
          <Text style={styles.bannerSubtitle}>Tap to see warning signs</Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      <Modal visible={expanded} animationType="slide" presentationStyle="pageSheet">
        <SafeArea edges={['top', 'bottom']} style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('dangerSigns.title')}</Text>
            <TouchableOpacity onPress={() => setExpanded(false)} accessibilityRole="button" accessibilityLabel={t('common.close')} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={styles.urgentBanner}><Ionicons name="warning" size={13} color={colors.white} /> {t('dangerSigns.subtitle')}</Text>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {[
              { label: t('dangerSigns.categories.pregnancy'), items: pregnancySigns },
              { label: t('dangerSigns.categories.labour'), items: labourSigns },
              { label: t('dangerSigns.categories.postpartum'), items: postpartumSigns },
              { label: t('dangerSigns.categories.newborn'), items: newbornSigns },
            ].map(({ label, items }) =>
              items.length > 0 ? (
                <View key={label} style={styles.section}>
                  <Text style={styles.sectionTitle}>{label}</Text>
                  {items.map((sign, i) => (
                    <View key={i} style={styles.signRow}>
                      <Ionicons name="warning" size={16} color={colors.danger} style={styles.signBullet} />
                      <View style={styles.signContent}>
                        <Text style={styles.signText}>{sign.sign}</Text>
                        <Text style={styles.signAction}>{sign.action}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null
            )}
          </ScrollView>

          <TouchableOpacity
            style={styles.goHospital}
            onPress={() => Alert.alert(t('dangerSigns.goToHospital'), 'Go to your nearest hospital or primary health center immediately.')}
            accessibilityRole="button"
          >
            <Text style={styles.goHospitalText}><Ionicons name="medkit-outline" size={16} color={colors.white} /> {t('dangerSigns.goToHospital')}</Text>
          </TouchableOpacity>
        </SafeArea>
      </Modal>
    </>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    banner: {
      backgroundColor: colors.dangerLight,
      borderRadius: 12,
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: colors.danger,
      marginHorizontal: 16,
      marginBottom: 8,
      minHeight: 44,
    },
    bannerEmoji: { marginRight: 12 },
    bannerText: { flex: 1 },
    bannerTitle: { fontSize: 15, fontWeight: '700', color: colors.danger },
    bannerSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    arrow: { fontSize: 22, color: colors.danger, fontWeight: '300' },
    modal: { flex: 1, backgroundColor: colors.background },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    modalTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
    closeBtn: { padding: 4, minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
    urgentBanner: {
      backgroundColor: colors.danger,
      color: colors.white,
      padding: 14,
      fontSize: 13,
      fontWeight: '600',
      lineHeight: 20,
    },
    scrollView: { flex: 1, padding: 16 },
    section: { marginBottom: 24 },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.border, paddingBottom: 6 },
    signRow: { flexDirection: 'row', marginBottom: 12, gap: 10 },
    signBullet: { marginTop: 2 },
    signContent: { flex: 1 },
    signText: { fontSize: 14, fontWeight: '600', color: colors.text, lineHeight: 20 },
    signAction: { fontSize: 12, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
    goHospital: {
      backgroundColor: colors.danger,
      margin: 16,
      borderRadius: 12,
      padding: 18,
      alignItems: 'center',
      minHeight: 52,
      justifyContent: 'center',
    },
    goHospitalText: { fontSize: 16, fontWeight: '700', color: colors.white },
  });
}
