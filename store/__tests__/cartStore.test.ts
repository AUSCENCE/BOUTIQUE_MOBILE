import { useCartStore } from '../cartStore';
import { Reference } from '@/types';

// mockReference mirrors what the API actually returns for a Reference
// (the shape addItem() expects) — not the CartItem it produces.
const mockReference: Reference = {
    id: 1,
    reference: 'REF-001',
    modele: null,
    image: 'shirt.png',
    image_url: null,
    produit: { id: 1, name: 'T-Shirt' },
    pivot: { prix_vente: 5000, prix_achat: 3000, stock: 10, quantite: 10 },
};

const mockReference2: Reference = {
    ...mockReference,
    id: 2,
    produit: { id: 2, name: 'Pantalon' },
};

// Pivot row id (99) intentionally differs from the real size id (5) — this
// mirrors real API data and guards against sending the wrong id to the backend
// (regression: addItem used to send the pivot id instead of taille.taille.id).
const mockTaille = { id: 99, quantite: 3, taille: { id: 5, libelle: 'XL' } };

describe('CartStore', () => {
    beforeEach(() => {
        useCartStore.getState().clearCart();
    });

    it('should add items correctly', () => {
        useCartStore.getState().addItem(mockReference);

        const items = useCartStore.getState().items;
        expect(items.length).toBe(1);
        expect(items[0].produit_nom).toBe('T-Shirt');
        expect(items[0].quantite).toBe(1);
    });

    it('should calculate subtotal correctly', () => {
        useCartStore.getState().addItem(mockReference);
        useCartStore.getState().addItem(mockReference2);

        const subtotal = useCartStore.getState().getSubtotal();
        // 5000 + 5000 = 10000
        expect(subtotal).toBe(10000);
    });

    it('should increase item quantity when adding identical product', () => {
        useCartStore.getState().addItem(mockReference);
        useCartStore.getState().addItem(mockReference); // Same item

        const items = useCartStore.getState().items;
        expect(items.length).toBe(1);
        expect(items[0].quantite).toBe(2);
    });

    it('should separate items with the same reference but different sizes', () => {
        useCartStore.getState().addItem(mockReference);
        useCartStore.getState().addItem(mockReference, mockTaille); // Same reference, different size

        const items = useCartStore.getState().items;
        expect(items.length).toBe(2);
    });

    it('should store the real size id (taille.taille.id), not the pivot row id', () => {
        useCartStore.getState().addItem(mockReference, mockTaille);

        const items = useCartStore.getState().items;
        expect(items[0].taille_id).toBe(mockTaille.taille.id); // 5
        expect(items[0].taille_id).not.toBe(mockTaille.id); // not 99
    });

    it('should correctly remove items when quantity is set to 0', () => {
        useCartStore.getState().addItem(mockReference);
        useCartStore.getState().updateQuantite(mockReference.id, 0);

        expect(useCartStore.getState().items.length).toBe(0);
    });

    // Le panier n'applique plus aucune remise : une réduction se demande après
    // la vente (workflow `reductions` du backend, validé par un responsable).
    // Le total doit donc rester strictement égal au sous-total.
    it('should never discount the total — the cart total equals the subtotal', () => {
        useCartStore.getState().addItem(mockReference);
        useCartStore.getState().addItem(mockReference2);

        const state = useCartStore.getState();
        expect(state.getTotal()).toBe(state.getSubtotal());
        expect(state.getTotal()).toBe(10000);
    });

    it('should attach a registered client (id drives server-side pricing)', () => {
        useCartStore.getState().setClient({
            id: '01HZX9YABCDEF',
            nom: 'Awa Traoré',
            telephone: '90000000',
            type_client_id: 2,
        });

        const state = useCartStore.getState();
        expect(state.clientId).toBe('01HZX9YABCDEF');
        expect(state.clientNom).toBe('Awa Traoré');
        expect(state.telephone).toBe('90000000');
    });

    it('should fall back to a walk-in sale when the client is cleared', () => {
        useCartStore.getState().setClient({
            id: '01HZX9YABCDEF',
            nom: 'Awa Traoré',
            telephone: '90000000',
        });
        useCartStore.getState().setClient(null);

        const state = useCartStore.getState();
        expect(state.clientId).toBeNull();
        expect(state.clientNom).toBe('');
    });

    it('should clear everything when clearCart is called', () => {
        useCartStore.getState().addItem(mockReference);
        useCartStore.getState().setClient({ id: '01HZX9', nom: 'Bob', telephone: '90000000' });
        useCartStore.getState().setModePaiement('kkiapay');

        useCartStore.getState().clearCart();

        const state = useCartStore.getState();
        expect(state.items.length).toBe(0);
        expect(state.clientId).toBeNull();
        expect(state.clientNom).toBe('');
        expect(state.modePaiement).toBe('especes');
    });
});
