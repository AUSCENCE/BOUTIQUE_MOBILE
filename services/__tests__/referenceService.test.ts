import { api } from '../api';
import referenceService from '../referenceService';

jest.mock('../api');

describe('referenceService', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should search product by barcode/qr code', async () => {
        const mockReference = { id: 10, reference: 'BARCODE123', pivot: { prix_vente: 5000 } };
        (api.get as jest.Mock).mockResolvedValue({ data: { datas: mockReference } });

        const result = await referenceService.searchByCode('BARCODE123');

        expect(api.get).toHaveBeenCalledWith('/references/search/BARCODE123');
        expect(result).toEqual({ datas: mockReference });
    });

    it('should throw or return null gracefully if not found', async () => {
        (api.get as jest.Mock).mockRejectedValue(new Error('Not found'));

        await expect(referenceService.searchByCode('NOT_EXIST')).rejects.toThrow('Not found');
    });
});
