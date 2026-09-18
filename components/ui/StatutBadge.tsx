import { Badge } from '@/components/ui/Badge';
import React from 'react';

type Variant = 'success' | 'error' | 'warning' | 'info' | 'default';

/**
 * Traduction centralisée des statuts renvoyés par l'API.
 *
 * Le backend n'est pas homogène : selon la table et l'ancienneté de la donnée,
 * un statut arrive en snake_case sans accent (`annulee`) ou accentué (`annulée`).
 * Les deux formes sont donc listées ici — comme le faisaient déjà, chacun dans
 * son coin et avec des libellés divergents, l'historique, le détail de vente et
 * la fiche client.
 */
const LABELS: Record<string, { label: string; variant: Variant }> = {
    // Commandes / ventes
    brouillon: { label: 'Brouillon', variant: 'default' },
    validee: { label: 'Validée', variant: 'info' },
    'validée': { label: 'Validée', variant: 'info' },
    payee: { label: 'Payée', variant: 'success' },
    'payée': { label: 'Payée', variant: 'success' },
    partiellement_payee: { label: 'Partiellement payée', variant: 'warning' },
    livree: { label: 'Livrée', variant: 'success' },
    'livrée': { label: 'Livrée', variant: 'success' },
    en_attente: { label: 'En attente', variant: 'warning' },
    en_preparation: { label: 'En préparation', variant: 'info' },
    prete: { label: 'Prête', variant: 'info' },
    annulee: { label: 'Annulée', variant: 'error' },
    'annulée': { label: 'Annulée', variant: 'error' },
    // Réductions / retours / attributions de stock
    acceptee: { label: 'Acceptée', variant: 'success' },
    'acceptée': { label: 'Acceptée', variant: 'success' },
    rejetee: { label: 'Rejetée', variant: 'error' },
    'rejetée': { label: 'Rejetée', variant: 'error' },
    valide: { label: 'Validé', variant: 'success' },
    rembourse: { label: 'Remboursé', variant: 'success' },
    'remboursé': { label: 'Remboursé', variant: 'success' },
    rejete: { label: 'Rejeté', variant: 'error' },
};

export function StatutBadge({ statut }: { statut?: string | null }) {
    if (!statut) return null;
    const entry = LABELS[statut.toLowerCase()];
    return <Badge label={entry?.label ?? statut} variant={entry?.variant ?? 'default'} />;
}
