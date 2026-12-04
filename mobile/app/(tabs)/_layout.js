// Les 5 onglets du bas, avec des icônes fines (SVG). Chaque fichier de ce
// dossier = un onglet : index.js → Accueil, activities.js → Activités, etc.
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../src/components/Icon';
import { colors, fonts } from '../../src/theme/tokens';

const ICONS = { index: 'home', activities: 'pulse', discover: 'compass', tasks: 'check', me: 'user' };

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          backgroundColor: '#171412',
          borderTopColor: colors.hairline,
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 8,
        },
        tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: 11 },
        tabBarIcon: ({ color }) => <Icon name={ICONS[route.name]} size={23} color={color} />,
        sceneStyle: { backgroundColor: colors.bg },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="activities" options={{ title: 'Activités' }} />
      <Tabs.Screen name="discover" options={{ title: 'Découvrir' }} />
      <Tabs.Screen name="tasks" options={{ title: 'Tâches' }} />
      <Tabs.Screen name="me" options={{ title: 'Moi' }} />
    </Tabs>
  );
}
