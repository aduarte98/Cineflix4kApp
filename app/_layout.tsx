import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <>
      <StatusBar style="light" backgroundColor="#000" />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#2FA8BF',
          tabBarInactiveTintColor: '#666',
          tabBarStyle: {
            backgroundColor: '#000',
            borderTopColor: '#333',
            height: 60,
            paddingBottom: 8,
            paddingTop: 8,
          },
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons 
                name={focused ? 'home' : 'home-outline'} 
                size={24} 
                color={color} 
              />
            ),
          }}
        />
        <Tabs.Screen
          name="MoviesScreen"
          options={{
            title: 'Filmes',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons 
                name={focused ? 'film' : 'film-outline'} 
                size={24} 
                color={color} 
              />
            ),
          }}
        />
        <Tabs.Screen
          name="SeriesScreen"
          options={{
            title: 'Séries',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons 
                name={focused ? 'tv' : 'tv-outline'} 
                size={24} 
                color={color} 
              />
            ),
          }}
        />
        <Tabs.Screen
          name="AnimesScreen"
          options={{
            title: 'Animes',
            tabBarIcon: ({ color, focused }) => (
              <MaterialIcons 
                name="animation" 
                size={24} 
                color={color} 
              />
            ),
          }}
        />
        <Tabs.Screen
          name="LiveTVScreen"
          options={{
            title: 'TV ao Vivo',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons 
                name={focused ? 'radio' : 'radio-outline'} 
                size={24} 
                color={color} 
              />
            ),
          }}
        />
        <Tabs.Screen
          name="ProfileScreen"
          options={{
            title: 'Perfil',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons 
                name={focused ? 'person' : 'person-outline'} 
                size={24} 
                color={color} 
              />
            ),
          }}
        />
        <Tabs.Screen name="(screens)/content" options={{ href: null }} />
        <Tabs.Screen name="(screens)/live-content" options={{ href: null }} />
        <Tabs.Screen name="(screens)/catalog/films" options={{ href: null }} />
        <Tabs.Screen name="(screens)/player" options={{ href: null }} />
        <Tabs.Screen name="(screens)/catalog/series" options={{ href: null }} />
      </Tabs>
    </>
  );
}