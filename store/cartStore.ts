import { create } from 'zustand';
import { CartItem, Client, Reference, Taille } from '../types';
import { toNumber } from '../utils/money';

interface CartStore {
    items: CartItem[];
    /**
     * Client enregistré rattaché à la vente (ULID). Envoyé comme `client_id` :
     * le backend s'en sert pour appliquer la grille tarifaire du `type_client`
     * (CommandeTools::addLines) — ce n'est donc pas qu'un libellé.
     */
    clientId: string | null;
    /** Nom libre, utilisé quand la vente est faite au comptoir sans client enregistré. */
    clientNom: string;
    modePaiement: 'especes' | 'kkiapay';
    montantRecu: number;
    telephone: string;

    // Actions
    addItem: (ref: Reference, taille?: Taille) => void;
    removeItem: (referenceId: number, tailleId?: number | null) => void;
    updateQuantite: (referenceId: number, quantite: number, tailleId?: number | null) => void;
    clearCart: () => void;
    setClient: (client: Client | null) => void;
    setClientNom: (nom: string) => void;
    setModePaiement: (mode: CartStore['modePaiement']) => void;
    setMontantRecu: (montant: number) => void;
    setTelephone: (tel: string) => void;

    // Computed
    getSubtotal: () => number;
    /**
     * Estimation locale uniquement. Le montant qui fait foi est celui renvoyé
     * par le serveur après création de la vente : le pricing engine peut appliquer
     * une grille tarifaire (taille / type de client) que le mobile ne connaît pas.
     */
    getTotal: () => number;
    getMonnaie: () => number;
    getItemCount: () => number;
}

// Build a unique key for cart items: reference_id + optional taille_id
const itemKey = (refId: number, tailleId?: number | null) => `${refId}-${tailleId ?? 'none'}`;
const itemKeyFromItem = (i: CartItem) => itemKey(i.reference_id, i.taille_id);

export const useCartStore = create<CartStore>((set, get) => ({
    items: [],
    clientId: null,
    clientNom: '',
    modePaiement: 'especes',
    montantRecu: 0,
    telephone: '',

    addItem: (ref, taille) => {
        const items = get().items;
        // `taille.id` is the pivot row's own id (ReferenceEntrepriseTaille.id) —
        // the backend expects the real size id (`taille.taille.id`) when validating
        // a sale, so that's what must be stored/sent as `taille_id`.
        const realTailleId = taille?.taille?.id ?? null;
        const key = itemKey(ref.id, realTailleId);
        const existing = items.find((i) => itemKeyFromItem(i) === key);

        if (existing) {
            set({
                items: items.map((i) =>
                    itemKeyFromItem(i) === key ? { ...i, quantite: i.quantite + 1 } : i
                ),
            });
        } else {
            set({
                items: [
                    ...items,
                    {
                        reference_id: ref.id,
                        referenceCode: ref.reference,
                        produit_nom: ref.produit?.name || 'Produit inconnu',
                        image_url: ref.image_url || ref.image,
                        // ref.pivot.prix_vente comes from the API as a numeric *string*
                        // (Laravel decimal-cast fields serialize that way) — coerce here,
                        // once, so every downstream consumer of prix_unitaire gets a real number.
                        prix_unitaire: toNumber(ref.pivot?.prix_vente),
                        stock: taille ? taille.quantite : (ref.pivot?.stock || 0),
                        quantite: 1,
                        taille_id: realTailleId,
                        taille_nom: taille?.taille?.libelle ?? null,
                    },
                ],
            });
        }
    },

    removeItem: (referenceId, tailleId) => {
        const key = itemKey(referenceId, tailleId);
        set({ items: get().items.filter((i) => itemKeyFromItem(i) !== key) });
    },

    updateQuantite: (referenceId, quantite, tailleId) => {
        if (quantite <= 0) {
            get().removeItem(referenceId, tailleId);
            return;
        }
        const key = itemKey(referenceId, tailleId);
        set({
            items: get().items.map((i) =>
                itemKeyFromItem(i) === key ? { ...i, quantite } : i
            ),
        });
    },

    clearCart: () => {
        set({
            items: [],
            clientId: null,
            clientNom: '',
            montantRecu: 0,
            modePaiement: 'especes',
            telephone: '',
        });
    },

    setClient: (client) =>
        set({
            clientId: client?.id ?? null,
            clientNom: client?.nom ?? '',
            telephone: client?.telephone ?? '',
        }),
    setClientNom: (nom) => set({ clientNom: nom }),
    setModePaiement: (mode) => set({ modePaiement: mode }),
    setMontantRecu: (montant) => set({ montantRecu: montant }),
    setTelephone: (tel) => set({ telephone: tel }),

    getSubtotal: () => {
        return get().items.reduce(
            (sum, item) => sum + item.prix_unitaire * item.quantite,
            0
        );
    },

    getTotal: () => {
        return get().getSubtotal();
    },

    getMonnaie: () => {
        return Math.max(0, get().montantRecu - get().getTotal());
    },

    getItemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantite, 0);
    },
}));
