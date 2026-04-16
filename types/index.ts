// Types for the Boutique Mobile App

export interface Taille {
    id: number;
    quantite: number;
    taille: {
        id: number;
        nom: string;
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
        nom: string;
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
            nom: string;
        };
    }[];
}

export interface PointDeVente {
    id: number;
    nom: string;
    adresse?: string;
    telephone?: string;
}
