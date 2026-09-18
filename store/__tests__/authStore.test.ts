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

    it('should expose the permissions of the current entreprise', () => {
        useAuthStore.getState().setPermissions(['index-commandes', 'update-commandes']);

        const state = useAuthStore.getState();
        expect(state.hasPermission('update-commandes')).toBe(true);
        expect(state.hasPermission('destroy-commandes')).toBe(false);
    });

    // Les permissions sont propres à une entreprise : les garder en changeant de
    // tenant afficherait, l'espace d'un instant, des actions non autorisées.
    it('should drop permissions when switching entreprise', () => {
        useAuthStore.getState().setContext('fake-token', 5, 'Boutique A');
        useAuthStore.getState().setPermissions(['update-commandes']);

        useAuthStore.getState().setContext('fake-token', 9, 'Boutique B');

        expect(useAuthStore.getState().permissions).toEqual([]);
    });

    it('should keep permissions when re-selecting the same entreprise', () => {
        useAuthStore.getState().setContext('fake-token', 5, 'Boutique A');
        useAuthStore.getState().setPermissions(['update-commandes']);

        useAuthStore.getState().setContext('fake-token', 5, 'Boutique A');

        expect(useAuthStore.getState().permissions).toEqual(['update-commandes']);
    });

    // L'abonnement est propre à une entreprise : en changer doit lever l'écran
    // bloquant, la nouvelle entreprise sera revérifiée à la prochaine requête.
    it('should reset the expired subscription flag when switching entreprise', () => {
        useAuthStore.getState().setContext('fake-token', 5, 'Boutique A');
        useAuthStore.getState().setAbonnementExpire(true);

        useAuthStore.getState().setContext('fake-token', 5, 'Boutique A');
        expect(useAuthStore.getState().abonnementExpire).toBe(true);

        useAuthStore.getState().setContext('fake-token', 9, 'Boutique B');
        expect(useAuthStore.getState().abonnementExpire).toBe(false);
    });

    it('should clear data on logout', async () => {
        const mockUser = { id: 1, name: 'x', email: 'x' };
        useAuthStore.getState().setAuth('fake-token', mockUser, []);
        useAuthStore.getState().setContext('fake-token', 5);
        useAuthStore.getState().setPermissions(['update-commandes']);
        useAuthStore.getState().setAbonnementExpire(true);

        await useAuthStore.getState().logout();

        const state = useAuthStore.getState();
        expect(state.token).toBeNull();
        expect(state.user).toBeNull();
        expect(state.currentEntrepriseId).toBeNull();
        expect(state.permissions).toEqual([]);
        expect(state.abonnementExpire).toBe(false);
    });
});
