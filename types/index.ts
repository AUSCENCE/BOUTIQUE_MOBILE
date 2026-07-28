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
    remise?: number; // percentage
    stock: number;
    taille_id?: number | null;
    taille_nom?: string | null;
}

export interface Reduction {
    id: number;
    nom: string;
    type: 'pourcentage' | 'montant';
    valeur: number;
    code?: string;
    actif?: boolean;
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
    reference: string;
    date_commande: string;
    date?: string;
    total?: number;
    montant_total?: number;
    remise?: number;
    statut: string;
    mode_paiement?: string;
    montant_recu?: number;
    monnaie?: number;
    client_nom?: string;
    client?: { id: number; nom?: string; };
    lignes: LigneVente[];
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
