import { api, getEntrepriseId } from '../api';
import saleService, { toDateParam } from '../saleService';

jest.mock('../api');

describe('saleService', () => {
    beforeEach(() => {
        (getEntrepriseId as jest.Mock).mockReturnValue(7);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should create direct sale scoped to the current entreprise', async () => {
        const mockVente = { id: 99, montant_total: 15000 };
        (api.post as jest.Mock).mockResolvedValue({ data: mockVente });

        const payload = {
            client_nom: 'Jean Dupont',
            mode_paiement: 'especes',
            montant_recu: 20000,
            lignes: [
                { reference_id: 1, quantite: 2, prix_unitaire: 5000 },
                { reference_id: 2, quantite: 1, prix_unitaire: 5000, taille_id: 5 },
            ],
        };

        const result = await saleService.createDirectSale(payload);

        expect(api.post).toHaveBeenCalledWith('/entreprises/7/ventes-directes', payload);
        expect(result).toEqual(mockVente);
    });

    // `client_id` n'est pas cosmétique : il fait basculer le backend sur la
    // grille tarifaire du type de client, donc il doit bien partir tel quel.
    it('should forward client_id so the backend applies the client price grid', async () => {
        (api.post as jest.Mock).mockResolvedValue({ data: { id: 1 } });

        await saleService.createDirectSale({
            client_id: '01HZX9YABCDEF',
            lignes: [{ reference_id: 1, quantite: 1, prix_unitaire: 10000 }],
        });

        expect(api.post).toHaveBeenCalledWith(
            '/entreprises/7/ventes-directes',
            expect.objectContaining({ client_id: '01HZX9YABCDEF' })
        );
    });

    // Vue « Jour » de l'historique : seul cet endpoint gère `date` et `search`.
    it('should query the day history with the date and search filters', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { datas: { data: [] } } });

        await saleService.listByDay('2026-08-31', 2, 'VTE-42');

        expect(api.get).toHaveBeenCalledWith(
            '/entreprises/7/commandes?type=vente_directe&date=2026-08-31&page=2&search=VTE-42'
        );
    });

    it('should omit the search param when no term is given', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { datas: { data: [] } } });

        await saleService.listByDay('2026-08-31');

        expect(api.get).toHaveBeenCalledWith(
            '/entreprises/7/commandes?type=vente_directe&date=2026-08-31&page=1'
        );
    });

    it('should throw when no entreprise is selected', async () => {
        (getEntrepriseId as jest.Mock).mockImplementation(() => {
            throw new Error('Aucune entreprise sélectionnée');
        });

        await expect(saleService.createDirectSale({ lignes: [] })).rejects.toThrow('Aucune entreprise sélectionnée');
    });
});

describe('toDateParam', () => {
    // `toISOString()` bascule en UTC : le 1er janvier à 00h30 en heure locale
    // (UTC+1) deviendrait le 31 décembre, et l'historique du jour serait vide.
    it('should format a date in local time, not UTC', () => {
        const minuitPasse = new Date(2026, 0, 1, 0, 30, 0);

        expect(toDateParam(minuitPasse)).toBe('2026-01-01');
    });

    it('should zero-pad month and day', () => {
        expect(toDateParam(new Date(2026, 8, 5))).toBe('2026-09-05');
    });
});
