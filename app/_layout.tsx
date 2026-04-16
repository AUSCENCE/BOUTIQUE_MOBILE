import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  useFonts,
} from '@expo-google-fonts/outfit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import '../global.css';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30_000,
    },
  },
});

function AuthGuard() {
  const { token, isLoading } = useAuthStore();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!token && !inAuthGroup) {
      // Not logged in → redirect to login
      router.replace('/(auth)/login');
    } else if (token && inAuthGroup) {
      // Already logged in → redirect to tabs
      router.replace('/(tabs)');
    }
  }, [token, isLoading, segments]);

  return null;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  const loadToken = useAuthStore((s) => s.loadToken);
  const loadTheme = useThemeStore((s) => s.loadTheme);
  const brandColor = useThemeStore((s) => s.colors.brand[500]);

  useEffect(() => {
    loadToken();
    loadTheme();
  }, [loadToken, loadTheme]);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthGuard />
      <Stack>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="modal/scanner"
          options={{
            presentation: 'modal',
            headerShown: false,
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="modal/paiement"
          options={{
            presentation: 'modal',
            title: 'Finaliser la vente',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/reduction"
          options={{
            presentation: 'modal',
            title: 'Appliquer une réduction',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/vente-detail"
          options={{
            presentation: 'modal',
            title: 'Détail de la vente',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/select-entreprise"
          options={{
            presentation: 'modal',
            headerShown: false,
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>
      <StatusBar style="light" />
    </QueryClientProvider>
  );
}
