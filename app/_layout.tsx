import { AbonnementExpire } from '@/components/ui/AbonnementExpire';
import { useSyncPermissions } from '@/hooks/use-can';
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

  // Rafraîchit les permissions de l'entreprise courante ; monté ici pour n'exister
  // qu'une fois dans l'app. Les permissions persistées servent en attendant.
  useSyncPermissions();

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
          name="modal/client-picker"
          options={{
            presentation: 'modal',
            title: 'Choisir un client',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/reduction-request"
          options={{
            presentation: 'modal',
            title: 'Demander une réduction',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/retour-form"
          options={{
            presentation: 'modal',
            title: 'Retour de marchandise',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="reductions/index"
          options={{
            title: 'Demandes de réduction',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="retours/index"
          options={{
            title: 'Retours et avoirs',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="notifications/index"
          options={{
            title: 'Notifications',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="attributions/index"
          options={{
            title: 'Mon stock attribué',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/kkiapay-checkout"
          options={{
            presentation: 'modal',
            title: 'Paiement Mobile Money',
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
        <Stack.Screen
          name="clients/index"
          options={{
            title: 'Clients',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="clients/[id]"
          options={{
            title: 'Détails client',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/client-form"
          options={{
            presentation: 'modal',
            title: 'Client',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="depenses/index"
          options={{
            title: 'Dépenses',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="depenses/categories"
          options={{
            title: 'Catégories de dépenses',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/depense-form"
          options={{
            presentation: 'modal',
            title: 'Dépense',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="presences/index"
          options={{
            title: 'Présences',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="presences/config"
          options={{
            title: 'Config. horaires',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="point-financier/index"
          options={{
            title: 'Point Financier',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="point-financier/[id]"
          options={{
            title: 'Détail du point',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
        <Stack.Screen
          name="modal/point-financier-form"
          options={{
            presentation: 'modal',
            title: 'Nouveau point financier',
            headerStyle: { backgroundColor: brandColor },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: 'Outfit_600SemiBold' },
          }}
        />
      </Stack>
      <AbonnementExpire />
      <StatusBar style="light" />
    </QueryClientProvider>
  );
}
