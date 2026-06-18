import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated, Dimensions, StyleSheet, Text, TouchableOpacity, View, Alert, Pressable,
} from 'react-native';
import { router, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';
import { useSidebarStore } from '../../store/sidebarStore';
import { useUserStore } from '../../store/userStore';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../services/supabase';

const SCREEN_WIDTH = Dimensions.get('window').width;
const DRAWER_WIDTH = Math.min(300, SCREEN_WIDTH * 0.8);

const NAV_LINKS = [
  { href: '/(tabs)/' as const, routeName: 'index', labelKey: 'tabs.home', icon: 'home-outline' },
  { href: '/(tabs)/journey' as const, routeName: 'journey', labelKey: 'tabs.journey', icon: 'list-outline' },
  { href: '/(tabs)/ask' as const, routeName: 'ask', labelKey: 'tabs.ask', icon: 'chatbubble-ellipses-outline' },
  { href: '/(tabs)/vaccines' as const, routeName: 'vaccines', labelKey: 'tabs.vaccines', icon: 'medkit-outline' },
  { href: '/(tabs)/findcare' as const, routeName: 'findcare', labelKey: 'tabs.findCare', icon: 'map-outline' },
];

// expo-router's usePathname() strips route group segments like "(tabs)", so
// compare against the bare route name instead of the full href with group.
function isActiveRoute(pathname: string, routeName: string): boolean {
  if (routeName === 'index') {
    return pathname === '/' || pathname === '/(tabs)' || pathname === '/(tabs)/';
  }
  return pathname === `/${routeName}` || pathname === `/(tabs)/${routeName}`;
}

export function Sidebar() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const isOpen = useSidebarStore((s) => s.isOpen);
  const close = useSidebarStore((s) => s.close);
  const profile = useUserStore((s) => s.profile);
  const setProfile = useUserStore((s) => s.setProfile);
  const setSession = useAuthStore((s) => s.setSession);
  const pathname = usePathname();

  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: isOpen ? 0 : -DRAWER_WIDTH,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: isOpen ? 1 : 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isOpen]);

  function navigateTo(href: string) {
    close();
    router.push(href as any);
  }

  function handleSignOut() {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            close();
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
    <>
      <Pressable
        style={[StyleSheet.absoluteFill, styles.backdropWrapper]}
        onPress={close}
        accessibilityLabel="Close menu"
        pointerEvents={isOpen ? 'auto' : 'none'}
      >
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
      </Pressable>

      <Animated.View
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={[
          styles.drawer,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16, transform: [{ translateX }] },
        ]}
      >
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={24} color={colors.primary} />
          </View>
          <Text style={styles.email} numberOfLines={1}>{profile?.email ?? ''}</Text>
          {profile?.status && (
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>
                {profile.status === 'pregnant' ? 'Pregnant' : 'Baby Arrived'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.divider} />

        <View style={styles.navSection}>
          {NAV_LINKS.map((link) => {
            const active = isActiveRoute(pathname, link.routeName);
            return (
              <TouchableOpacity
                key={link.href}
                style={[styles.navItem, active && styles.navItemActive]}
                onPress={() => navigateTo(link.href)}
                accessibilityRole="button"
              >
                <Ionicons name={link.icon as any} size={20} color={active ? colors.primary : colors.textSecondary} />
                <Text style={[styles.navItemText, active && styles.navItemTextActive]}>{t(link.labelKey)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.divider} />

        <View style={styles.navSection}>
          <TouchableOpacity style={styles.navItem} onPress={() => navigateTo('/settings')} accessibilityRole="button">
            <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.navItemText}>Settings</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => navigateTo('/privacy')} accessibilityRole="button">
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.navItemText}>Privacy Policy</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.signOutSection}>
          <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} accessibilityRole="button">
            <Ionicons name="log-out-outline" size={20} color={colors.danger} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    backdropWrapper: { zIndex: 999, elevation: 999 },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
    drawer: {
      position: 'absolute',
      top: 0,
      left: 0,
      bottom: 0,
      width: DRAWER_WIDTH,
      zIndex: 1000,
      elevation: 1000,
      backgroundColor: colors.surface,
      borderRightWidth: 1,
      borderRightColor: colors.border,
      paddingHorizontal: 16,
    },
    profileSection: { alignItems: 'flex-start', marginBottom: 8 },
    avatar: {
      width: 48, height: 48, borderRadius: 24,
      backgroundColor: colors.primaryLight,
      alignItems: 'center', justifyContent: 'center',
      marginBottom: 10,
    },
    email: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6, maxWidth: '100%' },
    statusPill: { backgroundColor: colors.primaryLight, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
    statusPillText: { fontSize: 12, fontWeight: '600', color: colors.primary },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 16 },
    navSection: { gap: 4 },
    navItem: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingVertical: 12, paddingHorizontal: 10, borderRadius: 10,
    },
    navItemActive: { backgroundColor: colors.primaryLight },
    navItemText: { fontSize: 15, fontWeight: '500', color: colors.textSecondary },
    navItemTextActive: { color: colors.primary, fontWeight: '700' },
    signOutSection: { marginTop: 'auto', paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
    signOutBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 10 },
    signOutText: { fontSize: 15, fontWeight: '600', color: colors.danger },
  });
}
