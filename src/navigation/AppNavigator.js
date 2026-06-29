import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import GaleriaScreen from '../screens/GaleriaScreen';
import MapaScreen from '../screens/MapaScreen';
import ViajeScreen from '../screens/ViajeScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Mapa"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tabActiva,
        tabBarInactiveTintColor: colors.tabInactiva,
        tabBarStyle: {
          backgroundColor: colors.tabFondo,
          borderTopColor: colors.borde,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0.5,
        },
      }}
    >
      <Tab.Screen
        name="Mapa"
        component={MapaScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 22 }}>🗺️</Text>
          ),
          tabBarLabel: 'Mapa',
        }}
      />
      <Tab.Screen
        name="Galería"
        component={GaleriaScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 22 }}>🖼️</Text>
          ),
          tabBarLabel: 'Galería',
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={TabNavigator} />
      <Stack.Screen
        name="ViajeScreen"
        component={ViajeScreen}
        options={{ presentation: 'modal' }}
      />
    </Stack.Navigator>
  );
}
