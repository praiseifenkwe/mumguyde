import { useMemo } from 'react';
import { ScrollView, Text, View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import type { ThemeColors } from '../hooks/useTheme';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/authStore';
import { useUserStore } from '../store/userStore';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000';

export default function PrivacyScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useAuthStore((s) => s.session);
  const setSession = useAuthStore((s) => s.setSession);
  const setProfile = useUserStore((s) => s.setProfile);

  function handleDeleteAccount() {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data (pregnancy dates, vaccine records). This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete My Account',
          style: 'destructive',
          onPress: async () => {
            if (!session?.user?.id) return;
            const userId = session.user.id;
            const token = session.access_token;

            try {
              const response = await fetch(`${API_BASE}/api/delete-account`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ userId }),
              });

              if (!response.ok) {
                Alert.alert('Error', 'Could not delete account. Please try again or contact privacy@helpmum.org');
                return;
              }
            } catch {
              Alert.alert('Error', 'Could not delete account. Check your connection and try again.');
              return;
            }

            await supabase.auth.signOut();
            setSession(null);
            setProfile(null);
            router.replace('/(auth)/email');
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backBtn}
        >
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Privacy Policy</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text style={styles.updated}>Last updated: June 2025</Text>

        <Text style={styles.section}>1. Who We Are</Text>
        <Text style={styles.body}>
          MumGuide is operated by HelpMum Nigeria. We are committed to protecting your personal data
          in accordance with the Nigeria Data Protection Regulation (NDPR) and the Nigeria Data
          Protection Act 2023 (NDPA).
        </Text>

        <Text style={styles.section}>2. Data We Collect</Text>
        <Text style={styles.body}>
          We collect only what is necessary to provide the service:{'\n\n'}
          • Email address (for account creation and OTP login){'\n'}
          • Preferred language{'\n'}
          • Pregnancy status (pregnant or delivered){'\n'}
          • Estimated due date or baby's date of birth{'\n'}
          • Vaccine records you choose to log{'\n'}
          • Push notification token (to send health reminders)
        </Text>

        <Text style={styles.section}>3. How We Use Your Data</Text>
        <Text style={styles.body}>
          Your data is used exclusively to:{'\n\n'}
          • Show you personalised weekly pregnancy content{'\n'}
          • Track your baby's vaccination schedule{'\n'}
          • Send reminders about antenatal visits and vaccines{'\n'}
          • Power the MamaBot AI health assistant (questions are not stored){'\n\n'}
          We do not sell, share, or transfer your personal data to third parties for marketing.
        </Text>

        <Text style={styles.section}>4. AI Chat Disclaimer</Text>
        <Text style={styles.body}>
          MamaBot provides general health information only. It is not a substitute for professional
          medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider
          for medical decisions. Your chat questions are processed by AI models hosted on
          HuggingFace and are not stored on our servers.
        </Text>

        <Text style={styles.section}>5. Data Storage & Security</Text>
        <Text style={styles.body}>
          Your data is stored securely on Supabase (hosted in the EU-West region). We use
          Row-Level Security (RLS) policies so that each user can only access their own data.
          All data in transit is encrypted via TLS.
        </Text>

        <Text style={styles.section}>6. Your Rights (NDPA 2023)</Text>
        <Text style={styles.body}>
          Under the Nigeria Data Protection Act 2023, you have the right to:{'\n\n'}
          • Access the personal data we hold about you{'\n'}
          • Request correction of inaccurate data{'\n'}
          • Request deletion of your account and all associated data{'\n'}
          • Withdraw consent at any time{'\n\n'}
          To exercise these rights, use the Delete Account option below or email us at
          privacy@helpmum.org
        </Text>

        <Text style={styles.section}>7. Contact</Text>
        <Text style={styles.body}>
          HelpMum Nigeria{'\n'}
          Email: privacy@helpmum.org{'\n'}
          Address: Lagos, Nigeria
        </Text>

        {session && (
          <View style={styles.deleteSection}>
            <Text style={styles.deleteTitle}>Delete My Account</Text>
            <Text style={styles.deleteBody}>
              Permanently deletes your account, pregnancy data, and vaccine records. This cannot be
              undone.
            </Text>
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleDeleteAccount}
              accessibilityRole="button"
              accessibilityLabel="Delete my account permanently"
            >
              <Text style={styles.deleteBtnText}>Delete My Account</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
      gap: 12,
    },
    backBtn: { padding: 4 },
    backText: { fontSize: 16, color: colors.primary, fontWeight: '600' },
    title: { fontSize: 18, fontWeight: '700', color: colors.text },
    scroll: { flex: 1 },
    content: { padding: 20, paddingBottom: 60 },
    updated: { fontSize: 13, color: colors.textSecondary, marginBottom: 20 },
    section: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 24, marginBottom: 8 },
    body: { fontSize: 15, color: colors.text, lineHeight: 24 },
    deleteSection: {
      marginTop: 40,
      padding: 20,
      backgroundColor: colors.dangerLight,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.danger,
    },
    deleteTitle: { fontSize: 17, fontWeight: '700', color: colors.danger, marginBottom: 8 },
    deleteBody: { fontSize: 14, color: colors.text, lineHeight: 22, marginBottom: 16 },
    deleteBtn: {
      backgroundColor: colors.danger,
      paddingVertical: 14,
      borderRadius: 8,
      alignItems: 'center',
    },
    deleteBtnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  });
}
