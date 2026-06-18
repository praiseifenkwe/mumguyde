import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Linking } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { SafeArea } from '../../components/ui/SafeArea';
import { MenuButton } from '../../components/navigation/MenuButton';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeColors } from '../../hooks/useTheme';

interface HealthCenter {
  id: string | number;
  name: string;
  lat: number;
  lon: number;
  address?: string;
  opening_hours?: string;
}

export default function FindCareScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [centers, setCenters] = useState<HealthCenter[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<HealthCenter | null>(null);

  async function requestPermission() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      setPermissionGranted(true);
      fetchLocation();
    }
  }

  async function fetchLocation() {
    setSearching(true);
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      setLocation(coords);
      await fetchHealthCenters(coords.lat, coords.lon);
    } catch (err) {
      // Location unavailable
    } finally {
      setSearching(false);
    }
  }

  async function fetchHealthCenters(lat: number, lon: number) {
    try {
      const query = `[out:json];(node[amenity=clinic](around:5000,${lat},${lon});node[amenity=hospital](around:5000,${lat},${lon});node[healthcare=centre](around:5000,${lat},${lon}););out body;`;
      const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
      const response = await fetch(url);
      const data = await response.json();

      const parsed: HealthCenter[] = (data.elements ?? []).slice(0, 30).map((el: any) => ({
        id: el.id,
        name: el.tags?.name ?? el.tags?.['amenity'] ?? 'Health Center',
        lat: el.lat,
        lon: el.lon,
        address: [el.tags?.['addr:street'], el.tags?.['addr:city']].filter(Boolean).join(', '),
        opening_hours: el.tags?.opening_hours,
      }));

      setCenters(parsed);
    } catch {
      // Overpass unavailable
    }
  }

  useEffect(() => {
    Location.getForegroundPermissionsAsync().then(({ status }) => {
      if (status === 'granted') {
        setPermissionGranted(true);
        fetchLocation();
      }
    });
  }, []);

  if (!permissionGranted) {
    return (
      <SafeArea>
        <View style={styles.permissionContainer}>
          <Ionicons name="location" size={64} color={colors.primary} />
          <Text style={styles.permissionTitle}>{t('findCare.title')}</Text>
          <Text style={styles.permissionText}>{t('findCare.locationPermission')}</Text>
          <TouchableOpacity style={styles.enableBtn} onPress={requestPermission} accessibilityRole="button">
            <Text style={styles.enableBtnText}>{t('findCare.enableLocation')}</Text>
          </TouchableOpacity>
        </View>
      </SafeArea>
    );
  }

  return (
    <SafeArea edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <MenuButton />
          <Text style={styles.title}>{t('findCare.title')}</Text>
        </View>
        <Text style={styles.subtitle}>{t('findCare.subtitle')}</Text>
      </View>

      {location ? (
        <MapView
          style={styles.map}
          provider={PROVIDER_DEFAULT}
          initialRegion={{ latitude: location.lat, longitude: location.lon, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
          showsUserLocation
          showsMyLocationButton
        >
          {centers.map((c) => (
            <Marker
              key={c.id}
              coordinate={{ latitude: c.lat, longitude: c.lon }}
              title={c.name}
              onPress={() => setSelected(c)}
              pinColor={colors.primary}
            />
          ))}
        </MapView>
      ) : (
        <View style={styles.mapPlaceholder}>
          {searching && <ActivityIndicator color={colors.primary} size="large" />}
          <Text style={styles.searchingText}>{searching ? t('findCare.searching') : ''}</Text>
        </View>
      )}

      {selected && (
        <View style={styles.selectedCard}>
          <View style={styles.selectedInfo}>
            <Text style={styles.selectedName}>{selected.name}</Text>
            {selected.address ? <Text style={styles.selectedAddress}>{selected.address}</Text> : null}
            {selected.opening_hours ? <Text style={styles.selectedHours}><Ionicons name="time-outline" size={11} color={colors.textSecondary} /> {selected.opening_hours}</Text> : null}
          </View>
          <TouchableOpacity
            style={styles.directionsBtn}
            onPress={() => Linking.openURL(`https://maps.google.com/?q=${selected.lat},${selected.lon}`)}
            accessibilityRole="link"
            accessibilityLabel={t('findCare.directions')}
          >
            <Text style={styles.directionsBtnText}>{t('findCare.directions')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {centers.length === 0 && !searching && location && (
        <View style={styles.noResults}>
          <Text style={styles.noResultsText}>{t('findCare.noResults')}</Text>
        </View>
      )}
    </SafeArea>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    header: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text },
    subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
    map: { flex: 1 },
    mapPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.borderLight },
    searchingText: { fontSize: 14, color: colors.textSecondary },
    permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, gap: 16 },
    permissionTitle: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
    permissionText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
    enableBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 32, paddingVertical: 14, minHeight: 52 },
    enableBtnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
    selectedCard: {
      position: 'absolute',
      bottom: 16,
      left: 16,
      right: 16,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    selectedInfo: { flex: 1 },
    selectedName: { fontSize: 15, fontWeight: '700', color: colors.text },
    selectedAddress: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    selectedHours: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
    directionsBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, marginLeft: 8, minHeight: 44, justifyContent: 'center' },
    directionsBtnText: { color: colors.white, fontSize: 13, fontWeight: '700' },
    noResults: { padding: 24, alignItems: 'center' },
    noResultsText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  });
}
