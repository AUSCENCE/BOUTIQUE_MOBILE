import { useCartStore } from '../cartStore';
import { CartItem } from '@/types';

// Let's create a mocked reference item to test
const mockReference: CartItem = {
    reference_id: 1,
    produit_nom: 'T-Shirt',
    prix_unitaire: 5000,
    quantite: 1,
    sous_total: 5000
};

const mockSizeReference: CartItem = {
    ...mockReference,
    reference_id: 1,
    taille_id: 5,
    taille_nom: 'XL'
};

describe('CartStore', () => {
    beforeEach(() => {
        // Reset Zustand store state before each test
        useCartStore.getState().clearCart();
    });

    it('should add items correctly', () => {
        useCartStore.getState().addItem(mockReference as any);

        const items = useCartStore.getState().items;
        expect(items.length).toBe(1);
        expect(items[0].produit_nom).toBe('T-Shirt');
        expect(items[0].quantite).toBe(1);
    });

    it('should calculate subtotal correctly', () => {
        useCartStore.getState().addItem(mockReference as any);
        useCartStore.getState().addItem(mockSizeReference as any);

        const subtotal = useCartStore.getState().getSubtotal();
        // 5000 + 5000 = 10000
        expect(subtotal).toBe(10000);
    });

    it('should increase item quantity when adding identical product', () => {
        useCartStore.getState().addItem(mockReference as any);
        useCartStore.getState().addItem(mockReference as any); // Same item

        const items = useCartStore.getState().items;
        expect(items.length).toBe(1);
        expect(items[0].quantite).toBe(2);
    });

    it('should separate items with the same reference but different sizes', () => {
        useCartStore.getState().addItem(mockReference as any);
        useCartStore.getState().addItem(mockSizeReference as any); // Same reference, different size

        const items = useCartStore.getState().items;
        expect(items.length).toBe(2);
    });

    it('should correctly remove items', () => {
        useCartStore.getState().addItem(mockReference as any);
        useCartStore.getState().updateQuantite(mockReference.reference_id, 0); // Sets to 0 removes

        expect(useCartStore.getState().items.length).toBe(0);
    });

    it('should calculate discounts correctly', () => {
        useCartStore.getState().addItem(mockReference as any); // subtotal 5000

        // Let's add 10% discount
        useCartStore.getState().setReductionManuelle(10);

        expect(useCartStore.getState().getMontantRemise()).toBe(500); // 10% of 5000
        expect(useCartStore.getState().getTotal()).toBe(4500);
    });

    it('should clear everything when clearCart is called', () => {
        useCartStore.getState().addItem(mockReference as any);
        useCartStore.getState().setClient({ id: 1, nom: 'Bob' }, 'Bob');
        useCartStore.getState().setModePaiement('carte');

        useCartStore.getState().clearCart();

        const state = useCartStore.getState();
        expect(state.items.length).toBe(0);
        expect(state.clientId).toBeNull();
        expect(state.clientNom).toBeNull();
        expect(state.modePaiement).toBe('especes');
    });
});
