import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../hooks/useTheme';
import { View, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ErrorBoundary } from '../../components/ui/ErrorBoundary';
import { Sidebar } from '../../components/navigation/Sidebar';

type IconFamily = 'ionicons' | 'material-community';

function TabIcon({
  family,
  name,
  focused,
}: {
  family: IconFamily;
  name: string;
  focused: boolean;
}) {
  const { colors } = useTheme();
  const color = focused ? colors.primary : colors.textLight;
  return (
    <View style={styles.iconContainer}>
      {family === 'ionicons' ? (
        <Ionicons name={name as any} size={22} color={color} />
      ) : (
        <MaterialCommunityIcons name={name as any} size={22} color={color} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  iconContainer: { alignItems: 'center', justifyContent: 'center' },
});

export default function TabLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <ErrorBoundary tabName="tabs">
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: colors.surface },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ focused }) => (
            <TabIcon family="ionicons" name={focused ? 'home' : 'home-outline'} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="journey"
        options={{
          title: t('tabs.journey'),
          tabBarIcon: ({ focused }) => (
            <TabIcon family="ionicons" name={focused ? 'list' : 'list-outline'} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="ask"
        options={{
          title: t('tabs.ask'),
          tabBarIcon: ({ focused }) => (
            <TabIcon
              family="ionicons"
              name={focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline'}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="vaccines"
        options={{
          title: t('tabs.vaccines'),
          tabBarIcon: ({ focused }) => (
            <TabIcon family="material-community" name="needle" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="findcare"
        options={{
          title: t('tabs.findCare'),
          tabBarIcon: ({ focused }) => (
            <TabIcon family="ionicons" name={focused ? 'map' : 'map-outline'} focused={focused} />
          ),
        }}
      />
    </Tabs>
    <Sidebar />
    </ErrorBoundary>
  );
}
