import { Vente } from '@/types';
import { api, getEntrepriseId, unwrap } from '../api';
import reductionService, { eligibiliteReduction } from '../reductionService';

jest.mock('../api', () => {
    const actual = jest.requireActual('../api');
    return {
        api: { get: jest.fn(), post: jest.fn() },
        getEntrepriseId: jest.fn(),
        // `unwrap` reste la vraie implémentation : c'est précisément ce qu'on veut tester.
        unwrap: actual.unwrap,
    };
});

const venteDeBase = (surcharge: Partial<Vente> = {}): Vente => ({
    id: 42,
    code: 'VTE-000042',
    date_commande: new Date().toISOString(),
    statut: 'payee',
    montant_total: 15000,
    lignes: [],
    reductions: [],
    ...surcharge,
});

describe('eligibiliteReduction', () => {
    it('autorise une vente payée du jour', () => {
        expect(eligibiliteReduction(venteDeBase()).ok).toBe(true);
    });

    it('autorise une vente validée du jour', () => {
        expect(eligibiliteReduction(venteDeBase({ statut: 'validee' })).ok).toBe(true);
    });

    // Règle backend : CommandeTools::requestReduction refuse hors du jour même.
    it('refuse une vente de la veille', () => {
        const hier = new Date();
        hier.setDate(hier.getDate() - 1);

        const resultat = eligibiliteReduction(venteDeBase({ date_commande: hier.toISOString() }));

        expect(resultat.ok).toBe(false);
        expect(resultat.motif).toMatch(/jour même/i);
    });

    it('refuse un statut non éligible', () => {
        const resultat = eligibiliteReduction(venteDeBase({ statut: 'brouillon' }));

        expect(resultat.ok).toBe(false);
        expect(resultat.motif).toMatch(/validées ou payées/i);
    });

    it('refuse une seconde demande tant que la première est en attente', () => {
        const resultat = eligibiliteReduction(
            venteDeBase({
                reductions: [
                    { id: 1, commande_id: 42, montant: 1000, statut: 'en_attente', demandeur_id: 7 },
                ],
            })
        );

        expect(resultat.ok).toBe(false);
        expect(resultat.motif).toMatch(/déjà en attente/i);
    });

    it('autorise une nouvelle demande après un rejet', () => {
        const resultat = eligibiliteReduction(
            venteDeBase({
                reductions: [
                    { id: 1, commande_id: 42, montant: 1000, statut: 'rejetee', demandeur_id: 7 },
                ],
            })
        );

        expect(resultat.ok).toBe(true);
    });
});

describe('reductionService', () => {
    beforeEach(() => {
        (getEntrepriseId as jest.Mock).mockReturnValue(7);
    });

    afterEach(() => jest.clearAllMocks());

    it('envoie un montant en devise sur la bonne commande', async () => {
        (api.post as jest.Mock).mockResolvedValue({
            data: { success: true, message: 'ok', datas: { id: 3, montant: 2500 } },
        });

        const reduction = await reductionService.request(42, 2500);

        expect(api.post).toHaveBeenCalledWith('/commandes/42/reductions', { montant: 2500 });
        expect(reduction.montant).toBe(2500);
    });

    // Le backend refuse en HTTP 200 avec success:false — sans unwrap, l'app
    // afficherait « demande enregistrée » alors que rien n'a été créé.
    it('lève une erreur quand le backend refuse en HTTP 200', async () => {
        (api.post as jest.Mock).mockResolvedValue({
            data: {
                success: false,
                message: 'La réduction doit être demandée le jour même de la vente.',
                datas: null,
            },
        });

        await expect(reductionService.request(42, 2500)).rejects.toThrow(
            'La réduction doit être demandée le jour même de la vente.'
        );
    });

    it('transmet le rejet lors de la validation', async () => {
        (api.post as jest.Mock).mockResolvedValue({
            data: { success: true, message: 'ok', datas: { id: 3, statut: 'rejetee' } },
        });

        await reductionService.validate(3, false);

        expect(api.post).toHaveBeenCalledWith('/reductions/3/valider', { valider: false });
    });

    it('filtre la liste par statut et scope sur l\'entreprise courante', async () => {
        (api.get as jest.Mock).mockResolvedValue({
            data: { success: true, message: 'ok', datas: { data: [], current_page: 1, last_page: 1, total: 0 } },
        });

        await reductionService.list(2, 'en_attente');

        expect(api.get).toHaveBeenCalledWith('/entreprises/7/reductions?page=2&statut=en_attente');
    });
});

describe('unwrap', () => {
    it('renvoie les données quand success vaut true', () => {
        expect(unwrap({ success: true, message: '', datas: { id: 1 } })).toEqual({ id: 1 });
    });
});
