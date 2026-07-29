import { create } from 'zustand';
import { CartItem, Reduction, Reference, Taille } from '../types';
import { toNumber } from '../utils/money';

interface CartStore {
    items: CartItem[];
    reduction: Reduction | null;
    reductionManuelle: number;
    clientNom: string;
    modePaiement: 'especes' | 'kkiapay';
    montantRecu: number;
    telephone: string;

    // Actions
    addItem: (ref: Reference, taille?: Taille) => void;
    removeItem: (referenceId: number, tailleId?: number | null) => void;
    updateQuantite: (referenceId: number, quantite: number, tailleId?: number | null) => void;
    clearCart: () => void;
    applyReduction: (reduction: Reduction | null) => void;
    setReductionManuelle: (pct: number) => void;
    setClientNom: (nom: string) => void;
    setModePaiement: (mode: CartStore['modePaiement']) => void;
    setMontantRecu: (montant: number) => void;
    setTelephone: (tel: string) => void;

    // Computed
    getSubtotal: () => number;
    getMontantRemise: () => number;
    getTotal: () => number;
    getMonnaie: () => number;
    getItemCount: () => number;
}

// Build a unique key for cart items: reference_id + optional taille_id
const itemKey = (refId: number, tailleId?: number | null) => `${refId}-${tailleId ?? 'none'}`;
const itemKeyFromItem = (i: CartItem) => itemKey(i.reference_id, i.taille_id);

export const useCartStore = create<CartStore>((set, get) => ({
    items: [],
    reduction: null,
    reductionManuelle: 0,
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
            reduction: null,
            reductionManuelle: 0,
            clientNom: '',
            montantRecu: 0,
            modePaiement: 'especes',
            telephone: '',
        });
    },

    applyReduction: (reduction) => set({ reduction }),
    setReductionManuelle: (pct) => set({ reductionManuelle: pct }),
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

    getMontantRemise: () => {
        const subtotal = get().getSubtotal();
        const { reduction, reductionManuelle } = get();
        let remisePct = reductionManuelle;
        if (reduction) {
            if (reduction.type === 'pourcentage') {
                remisePct += toNumber(reduction.valeur);
            } else {
                return toNumber(reduction.valeur) + (subtotal * reductionManuelle) / 100;
            }
        }
        return (subtotal * remisePct) / 100;
    },

    getTotal: () => {
        return Math.max(0, get().getSubtotal() - get().getMontantRemise());
    },

    getMonnaie: () => {
        return Math.max(0, get().montantRecu - get().getTotal());
    },

    getItemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantite, 0);
    },
}));
