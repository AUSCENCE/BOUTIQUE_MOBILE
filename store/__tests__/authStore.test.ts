import { useAuthStore } from '../authStore';

// Mock Expo SecureStore
jest.mock('expo-secure-store', () => ({
    setItemAsync: jest.fn(),
    getItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

describe('AuthStore', () => {
    beforeEach(() => {
        useAuthStore.getState().logout();
    });

    it('should be unauthenticated by default', () => {
        const state = useAuthStore.getState();
        expect(state.token).toBeNull();
        expect(state.user).toBeNull();
        expect(state.currentEntrepriseId).toBeNull();
    });

    it('should log in correctly', () => {
        const mockUser = { id: 1, name: 'Test', email: 'test@example.com' };
        useAuthStore.getState().login('fake-token', mockUser as any, 5);

        const state = useAuthStore.getState();
        expect(state.token).toBe('fake-token');
        expect(state.user).toEqual(mockUser);
        expect(state.currentEntrepriseId).toBe(5);
    });

    it('should change current entreprise', () => {
        useAuthStore.getState().setCurrentEntreprise(12);

        expect(useAuthStore.getState().currentEntrepriseId).toBe(12);
    });

    it('should clear data on logout', () => {
        useAuthStore.getState().login('fake-token', { id: 1, name: 'x', email: 'x' } as any, 5);
        useAuthStore.getState().logout();

        const state = useAuthStore.getState();
        expect(state.token).toBeNull();
        expect(state.user).toBeNull();
        expect(state.currentEntrepriseId).toBeNull();
    });
});
