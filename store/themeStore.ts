import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { Colors as DefaultColors } from '@/constants/Colors';

const THEME_KEY = 'boutique_theme_settings';

// Helper to convert HEX to RGB
const hexToRgb = (hex: string): [number, number, number] | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
        : null;
};

// Helper to calculate a shade (lightness/darkness)
const calculateShade = (rgb: [number, number, number], factor: number): string => {
    const [r, g, b] = rgb;
    const mixColor = factor < 0 ? 0 : 255;
    const weight = Math.abs(factor);

    const calc = (value: number) => Math.round(value + (mixColor - value) * weight);

    const hexR = calc(r).toString(16).padStart(2, '0');
    const hexG = calc(g).toString(16).padStart(2, '0');
    const hexB = calc(b).toString(16).padStart(2, '0');

    return `#${hexR}${hexG}${hexB}`;
};

export interface ThemeColors {
    brand: Record<number, string>;
    gray: typeof DefaultColors.gray;
    success: typeof DefaultColors.success;
    error: typeof DefaultColors.error;
    warning: typeof DefaultColors.warning;
    white: string;
    black: string;
}

interface ThemeState {
    primaryColor: string | null;
    currency: string;
    colors: ThemeColors;
    isLoading: boolean;
    setTheme: (primaryColor: string, currency: string) => void;
    loadTheme: () => Promise<void>;
    resetTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
    primaryColor: null,
    currency: 'XOF', // Default FR
    colors: DefaultColors as ThemeColors, // Initial fallback
    isLoading: true,

    setTheme: async (primaryColor, currency) => {
        const rgb = hexToRgb(primaryColor);
        if (rgb) {
            const dynamicBrand = {
                25: calculateShade(rgb, 0.95),
                50: calculateShade(rgb, 0.9),
                100: calculateShade(rgb, 0.8),
                200: calculateShade(rgb, 0.6),
                300: calculateShade(rgb, 0.4),
                400: calculateShade(rgb, 0.2),
                500: primaryColor,
                600: calculateShade(rgb, -0.2),
                700: calculateShade(rgb, -0.4),
                800: calculateShade(rgb, -0.6),
                900: calculateShade(rgb, -0.75),
                950: calculateShade(rgb, -0.85),
            };

            const newColors = { ...DefaultColors, brand: dynamicBrand };

            // Persist locally for immediate load next time
            await SecureStore.setItemAsync(THEME_KEY, JSON.stringify({ primaryColor, currency }));

            set({ primaryColor, currency, colors: newColors });
        } else {
            set({ currency });
        }
    },

    loadTheme: async () => {
        try {
            const data = await SecureStore.getItemAsync(THEME_KEY);
            if (data) {
                const parsed = JSON.parse(data);
                if (parsed.primaryColor) {
                    await get().setTheme(parsed.primaryColor, parsed.currency || 'XOF');
                }
            }
        } catch {
            // Ignore parse errors, stick to default
        } finally {
            set({ isLoading: false });
        }
    },

    resetTheme: async () => {
        await SecureStore.deleteItemAsync(THEME_KEY);
        set({
            primaryColor: null,
            currency: 'XOF',
            colors: DefaultColors as ThemeColors,
        });
    }
}));

// Convenience hook
export const useAppTheme = () => useThemeStore((state) => state.colors);
