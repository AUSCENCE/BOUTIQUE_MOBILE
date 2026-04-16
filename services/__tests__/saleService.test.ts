import { api } from '../api';
import saleService from '../saleService';

jest.mock('../api');

describe('saleService', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should create direct sale with all correct fields including payment info', async () => {
        const mockVente = { id: 99, montant_total: 15000 };
        (api.post as jest.Mock).mockResolvedValue({ data: mockVente });

        const payload = {
            client_nom: 'Jean Dupont',
            mode_paiement: 'especes',
            montant_recu: 20000,
            lignes: [
                { reference_id: 1, quantite: 2, prix_unitaire: 5000 },
                { reference_id: 2, quantite: 1, prix_unitaire: 5000, taille_id: 5 }
            ]
        };

        const result = await saleService.createDirectSale(payload);

        expect(api.post).toHaveBeenCalledWith('/ventes-directes', payload);
        expect(result).toEqual(mockVente);
    });

    it('should calculate and send correct remise when applying a reduction', async () => {
        const payload = {
            mode_paiement: 'mobile_money',
            lignes: [
                { reference_id: 1, quantite: 1, prix_unitaire: 10000, remise: 1000 }
            ] // 10% reduction
        };
        (api.post as jest.Mock).mockResolvedValue({ data: { id: 1 } });

        await saleService.createDirectSale(payload);

        expect(api.post).toHaveBeenCalledWith('/ventes-directes', expect.objectContaining({
            mode_paiement: 'mobile_money',
            lignes: expect.arrayContaining([
                expect.objectContaining({ remise: 1000 })
            ])
        }));
    });
});
