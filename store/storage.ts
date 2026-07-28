import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// expo-secure-store has no web implementation (native module is a stub on web),
// so persistence falls back to localStorage there. Native platforms keep using
// the OS keychain/keystore via SecureStore.
export const storage = {
    async getItem(key: string): Promise<string | null> {
        if (Platform.OS === 'web') {
            try {
                return localStorage.getItem(key);
            } catch {
                return null;
            }
        }
        return SecureStore.getItemAsync(key);
    },

    async setItem(key: string, value: string): Promise<void> {
        if (Platform.OS === 'web') {
            try {
                localStorage.setItem(key, value);
            } catch {
                // ignore (e.g. private browsing quota errors)
            }
            return;
        }
        await SecureStore.setItemAsync(key, value);
    },

    async deleteItem(key: string): Promise<void> {
        if (Platform.OS === 'web') {
            try {
                localStorage.removeItem(key);
            } catch {
                // ignore
            }
            return;
        }
        await SecureStore.deleteItemAsync(key);
    },
};
