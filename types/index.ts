// Types for the Boutique Mobile App

export interface Taille {
    id: number;
    quantite: number;
    taille: {
        id: number;
        libelle: string;
    };
}

export interface ReferencePivot {
    prix_vente: number;
    prix_achat: number;
    stock: number;
    quantite: number;
    tailles?: Taille[];
}

export interface Marque {
    id: number;
    name: string;
}

export interface Categorie {
    id: number;
    name: string;
}

export interface ProduitData {
    id: number;
    name: string;
    categorie?: Categorie;
}

export interface Reference {
    id: number;
    reference: string;
    modele: string | null;
    image: string;
    image_url: string | null;
    produit: ProduitData;
    marque?: Marque;
    pivot: ReferencePivot;
}

export interface CartItem {
    reference_id: number;
    referenceCode: string;
    produit_nom: string;
    image_url: string | null;
    prix_unitaire: number;
    quantite: number;
    stock: number;
    taille_id?: number | null;
    taille_nom?: string | null;
}

export interface UserRef {
    id: number;
    name: string;
}

/**
 * Demande de réduction sur une vente déjà enregistrée (table `reductions`).
 * Ce n'est **pas** un catalogue de remises prédéfinies : le backend n'en a pas.
 * Cycle de vie : un vendeur demande (`en_attente`), un valideur tranche
 * (`validee` → `commande.montant_total` est décrémenté, ou `rejetee`).
 */
export interface Reduction {
    id: number;
    commande_id: number;
    montant: number | string;
    statut: 'en_attente' | 'validee' | 'rejetee';
    statut_commande_lors_de_reduction?: string;
    demandeur_id: number;
    demandeur?: UserRef | null;
    valide_par?: number | null;
    validateur?: UserRef | null;
    date_validation?: string | null;
    created_at?: string;
    commande?: Vente;
}

export interface Facture {
    id: number;
    numero: string;
    commande_id: number;
    montant_total: number;
    montant_paye: number;
    reste_a_payer: number;
    statut: 'impayee' | 'partiellement_payee' | 'payee';
    date_facture?: string;
}

export interface Reglement {
    id: number;
    facture_id: number;
    commande_id?: number;
    montant: number;
    mode_paiement: 'especes' | 'kkiapay';
    reference_transaction?: string | null;
    statut: string;
    date_reglement?: string;
}

// Representing "Commande" which is mapped to sales
export interface Vente {
    id: number;
    /** Numéro de vente réel côté backend (`commandes.code`, ex. "VTE-000123"). */
    code: string;
    /**
     * Le modèle Commande n'a pas de colonne `reference` — ce champ n'existe que
     * pour les anciens appelants et vaut toujours `undefined` en pratique.
     * Afficher `code`.
     */
    reference?: string;
    type?: 'vente_directe' | 'commande';
    date_commande: string;
    date?: string;
    total?: number;
    montant_total?: number;
    montant_paye?: number;
    reste_a_payer?: number;
    /** Pas de colonne `remise` sur Commande : dériver des `reductions` validées + `lignes[].remise`. */
    remise?: number;
    statut: string;
    mode_paiement?: string;
    montant_recu?: number;
    monnaie?: number;
    client_nom?: string;
    client?: { id: string; nom?: string; telephone?: string } | null;
    client_id?: string | null;
    user?: UserRef | null;
    lignes: LigneVente[];
    reductions?: Reduction[];
    retours?: RetourCommande[];
    factures?: Facture[];
    reglements?: Reglement[];
}

export interface LigneRetour {
    id: number;
    ligne_commande_id: number;
    reference_id: number;
    taille_id?: number | null;
    quantite_retournee: number;
    prix_unitaire: number | string;
    sous_total?: number | string;
    reference?: { produit?: { name: string }; reference: string };
    taille?: { id: number; libelle: string } | null;
}

export interface RetourCommande {
    id: number;
    code: string;
    commande_id: number;
    montant_avoir: number | string;
    motif?: string | null;
    statut: 'en_attente' | 'valide' | 'rembourse' | 'rejete';
    created_at?: string;
    commande?: Vente;
    user?: UserRef | null;
    lignes?: LigneRetour[];
}

export interface AttributionStock {
    id: number;
    vendeur_id: number;
    vendeur?: UserRef | null;
    reference_entreprise_id: number;
    reference_entreprise?: {
        id: number;
        reference?: { reference: string; produit?: { name: string } };
    } | null;
    taille_id?: number | null;
    taille?: { id: number; libelle: string } | null;
    quantite: number;
    quantite_restante: number;
    statut: 'en_attente' | 'acceptee' | 'rejetee';
    created_at?: string;
}

/** Notification Laravel (`notifications`), telle que renvoyée par GET /notifications. */
export interface AppNotification {
    id: string; // UUID
    type: string;
    data: Record<string, any>;
    read_at: string | null;
    created_at: string;
}

/** Sous-ensemble de DashboardController::buildStats() utilisé par l'app mobile. */
export interface DashboardStats {
    orders_count: number;
    ca_brut: number | string;
    ca_net: number | string;
    total_retours: number | string;
    total_reductions: number | string;
    low_stock_count: number;
    solde_caisse: number | string;
}

export interface LigneVente {
    id: number;
    reference_id: number;
    quantite: number;
    prix_unitaire: number;
    remise?: number;
    total?: number;
    sous_total?: number;
    reference?: {
        produit?: { name: string };
        reference: string;
    };
    taille?: {
        id: number;
        libelle: string;
    };
    produit_nom?: string;
}

export interface Commande {
    id: number;
    reference: string;
    date: string;
    date_commande?: string;
    statut: 'en_attente' | 'en_preparation' | 'prete' | 'livree' | 'annulee' | 'validee';
    total?: number;
    montant_total?: number;
    client?: string | { id: number; nom?: string };
    code_qr?: string;
    lignes: {
        id: number;
        produit_id?: number;
        produit_nom?: string;
        quantite: number;
        prix_unitaire: number;
        total?: number;
        sous_total?: number;
        taille?: {
            id: number;
            libelle: string;
        };
    }[];
}

export interface PointDeVente {
    id: number;
    nom: string;
    adresse?: string;
    telephone?: string;
}

export interface TypeClient {
    id: number;
    nom: string;
}

export interface Client {
    id: string; // ULID (Client uses HasUlids on the backend), not a number
    nom: string | null;
    telephone: string;
    email?: string | null;
    adresse?: string | null;
    type_client_id?: number | null;
    type_client?: TypeClient | null;
    latitude?: number | null;
    longitude?: number | null;
}

export interface ClientCommande {
    id: number;
    code: string;
    created_at: string;
    statut: string;
    total: number;
    total_paye: number;
    reste_a_payer: number;
}

export interface ClientDetails {
    client: Client;
    commandes: ClientCommande[];
    total_commandes: number;
    total_achats: number;
    total_creances: number;
}

export interface CategorieDepense {
    id: number;
    nom: string;
    slug: string;
    description?: string | null;
}

export interface Depense {
    id: number;
    libelle: string;
    montant: number;
    date_depense: string;
    categorie_id: number;
    categorie?: CategorieDepense;
    statut: 'paye' | 'en_attente';
    source_type?: string | null;
    source_id?: number | null;
}

export interface DepenseStat {
    categorie: string;
    total: number;
    count: number;
}

export interface PointFinancier {
    id: number;
    user_id: number;
    user?: { id: number; name: string };
    date_debut: string;
    date_fin: string;
    montant_ventes_calcule: number;
    montant_declare: number | null;
    ecart: number | null;
    statut: 'en_attente' | 'valide' | 'rejete';
    observation: string | null;
    valide_par: number | null;
    valide_le: string | null;
    validateur?: { id: number; name: string } | null;
}

export interface PresencePerimetre {
    id: number;
    entreprise_id: number;
    nom: string;
    latitude: number;
    longitude: number;
    actif: boolean;
}

export interface Presence {
    id: number;
    user_id: number;
    user?: { id: number; name: string };
    date: string;
    heure_arrivee: string | null;
    heure_depart: string | null;
    statut: 'present' | 'absent' | 'retard' | 'conge';
    heures_supp: number | null;
    observation: string | null;
    valide_par: number | null;
    valide_le: string | null;
    latitude_arrivee?: number | null;
    longitude_arrivee?: number | null;
    latitude_depart?: number | null;
    longitude_depart?: number | null;
    perimetre_id?: number | null;
    distance_metres?: number | null;
    perimetre?: PresencePerimetre | null;
    validateur?: { id: number; name: string } | null;
}
