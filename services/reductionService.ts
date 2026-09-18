import { Reduction, Vente } from '@/types';
import { ApiEnvelope, api, getEntrepriseId, unwrap } from './api';

/** Page paginée Laravel. */
interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
}

/** Statuts de commande pour lesquels le backend accepte une demande de réduction. */
const STATUTS_ELIGIBLES = ['validee', 'payee'];

export interface Eligibilite {
    ok: boolean;
    /** Motif du refus, affichable tel quel à l'utilisateur. */
    motif?: string;
}

function estAujourdhui(dateStr?: string): boolean {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return false;
    return d.toDateString() === new Date().toDateString();
}

/**
 * Rejoue côté client les règles de `CommandeTools::requestReduction` afin
 * d'expliquer le refus *avant* l'appel réseau, au lieu d'afficher un message
 * d'erreur générique après coup. Le backend reste l'autorité : ces règles sont
 * un miroir, pas un remplacement.
 */
export function eligibiliteReduction(vente?: Vente | null): Eligibilite {
    if (!vente) return { ok: false, motif: 'Vente introuvable.' };

    if (!estAujourdhui(vente.date_commande ?? vente.date)) {
        return { ok: false, motif: 'Une réduction ne peut être demandée que le jour même de la vente.' };
    }

    if (!STATUTS_ELIGIBLES.includes(vente.statut)) {
        return {
            ok: false,
            motif: `Vente au statut « ${vente.statut} » : seules les ventes validées ou payées peuvent faire l'objet d'une réduction.`,
        };
    }

    if ((vente.reductions ?? []).some((r) => r.statut === 'en_attente')) {
        return { ok: false, motif: 'Une demande de réduction est déjà en attente de validation sur cette vente.' };
    }

    return { ok: true };
}

/**
 * Workflow de demande de réduction sur une vente déjà enregistrée.
 *
 * Tout passe par `unwrap()` : le backend refuse une demande hors délai ou sur un
 * mauvais statut avec un HTTP **200** + `success: false` (CommandeTools::requestReduction),
 * donc sans unwrap un refus passerait pour un succès.
 */
const reductionService = {
    /** POST /commandes/{id}/reductions — `montant` en devise, pas en pourcentage. */
    async request(commandeId: number, montant: number): Promise<Reduction> {
        const response = await api.post<ApiEnvelope<Reduction>>(
            `/commandes/${commandeId}/reductions`,
            { montant }
        );
        return unwrap(response.data);
    },

    /** POST /reductions/{id}/valider — `valider: false` rejette la demande. */
    async validate(reductionId: number, valider: boolean): Promise<Reduction> {
        const response = await api.post<ApiEnvelope<Reduction>>(
            `/reductions/${reductionId}/valider`,
            { valider }
        );
        return unwrap(response.data);
    },

    /** GET /entreprises/{id}/reductions — demandes de l'entreprise, filtrables par statut. */
    async list(page = 1, statut?: Reduction['statut']): Promise<Paginated<Reduction>> {
        let url = `/entreprises/${getEntrepriseId()}/reductions?page=${page}`;
        if (statut) url += `&statut=${statut}`;
        const response = await api.get<ApiEnvelope<Paginated<Reduction>>>(url);
        return unwrap(response.data);
    },
};

export default reductionService;
