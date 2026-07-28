import { Facture, Reglement } from '@/types';
import { api, unwrap } from './api';

const factureService = {
    /**
     * Génère la facture d'une commande déjà validée, ou réutilise celle qui
     * existe déjà (le backend renvoie success:false + la facture existante
     * dans `datas` si on appelle deux fois — on traite ça comme un succès).
     * POST /commandes/{id}/generer-facture
     */
    async ensureFacture(commandeId: number): Promise<Facture> {
        const response = await api.post(`/commandes/${commandeId}/generer-facture`);
        const data = response.data;
        if (!data.success && data.datas?.id) {
            return data.datas as Facture;
        }
        return unwrap<Facture>(data);
    },

    /**
     * POST /factures/{id}/reglements/especes
     */
    async payerEspeces(factureId: number, montant: number): Promise<Reglement> {
        const response = await api.post(`/factures/${factureId}/reglements/especes`, { montant });
        return unwrap<Reglement>(response.data);
    },

    /**
     * POST /factures/{id}/reglements/kkiapay
     * Pas de paramètre montant : le backend re-dérive le montant depuis la
     * transaction KKiaPay vérifiée côté serveur, il ignore toute valeur envoyée.
     */
    async payerKkiapay(factureId: number, transactionId: string): Promise<Reglement> {
        const response = await api.post(`/factures/${factureId}/reglements/kkiapay`, { transaction_id: transactionId });
        return unwrap<Reglement>(response.data);
    },
};

export default factureService;
