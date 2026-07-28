import { api, getEntrepriseId } from '../api';
import saleService from '../saleService';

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

    it('should send the correct remise when applying a reduction', async () => {
        const payload = {
            mode_paiement: 'mobile_money',
            lignes: [
                { reference_id: 1, quantite: 1, prix_unitaire: 10000, remise: 1000 },
            ], // 10% reduction
        };
        (api.post as jest.Mock).mockResolvedValue({ data: { id: 1 } });

        await saleService.createDirectSale(payload);

        expect(api.post).toHaveBeenCalledWith('/entreprises/7/ventes-directes', expect.objectContaining({
            mode_paiement: 'mobile_money',
            lignes: expect.arrayContaining([
                expect.objectContaining({ remise: 1000 }),
            ]),
        }));
    });

    it('should throw when no entreprise is selected', async () => {
        (getEntrepriseId as jest.Mock).mockImplementation(() => {
            throw new Error('Aucune entreprise sélectionnée');
        });

        await expect(saleService.createDirectSale({ lignes: [] })).rejects.toThrow('Aucune entreprise sélectionnée');
    });
});
