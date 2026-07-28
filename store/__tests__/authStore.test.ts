import { useAuthStore } from '../authStore';

// Mock Expo SecureStore
jest.mock('expo-secure-store', () => ({
    setItemAsync: jest.fn(),
    getItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

describe('AuthStore', () => {
    beforeEach(async () => {
        await useAuthStore.getState().logout();
    });

    it('should be unauthenticated by default', () => {
        const state = useAuthStore.getState();
        expect(state.token).toBeNull();
        expect(state.user).toBeNull();
        expect(state.currentEntrepriseId).toBeNull();
    });

    it('should set auth (login) correctly', () => {
        const mockUser = { id: 1, name: 'Test', email: 'test@example.com' };
        const mockEntreprises = [{ id: 5, nom: 'Boutique A' }];
        useAuthStore.getState().setAuth('fake-token', mockUser, mockEntreprises);

        const state = useAuthStore.getState();
        expect(state.token).toBe('fake-token');
        expect(state.user).toEqual(mockUser);
        expect(state.entreprises).toEqual(mockEntreprises);
    });

    it('should set the entreprise context', () => {
        useAuthStore.getState().setContext('fake-token', 12, 'Boutique B');

        const state = useAuthStore.getState();
        expect(state.currentEntrepriseId).toBe(12);
        expect(state.currentEntrepriseNom).toBe('Boutique B');
    });

    it('should clear data on logout', async () => {
        const mockUser = { id: 1, name: 'x', email: 'x' };
        useAuthStore.getState().setAuth('fake-token', mockUser, []);
        useAuthStore.getState().setContext('fake-token', 5);

        await useAuthStore.getState().logout();

        const state = useAuthStore.getState();
        expect(state.token).toBeNull();
        expect(state.user).toBeNull();
        expect(state.currentEntrepriseId).toBeNull();
    });
});
