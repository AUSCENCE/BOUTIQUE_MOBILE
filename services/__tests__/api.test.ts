import { estAbonnementExpire, messageErreurApi } from '../api';

jest.mock('expo-secure-store', () => ({
    setItemAsync: jest.fn(),
    getItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

/** Forme d'une erreur axios sur réponse HTTP non-2xx. */
const erreurHttp = (status: number, data: unknown) => ({
    message: `Request failed with status code ${status}`,
    response: { status, data },
});

describe('messageErreurApi', () => {
    // ApiResponseTools::format() répond 422 quand success=false : sans cette
    // extraction, l'écran afficherait « Request failed with status code 422 ».
    it('reprend le message métier renvoyé par le backend', () => {
        const erreur = erreurHttp(422, {
            success: false,
            message: 'Cette réduction a déjà été traitée.',
            datas: null,
        });

        expect(messageErreurApi(erreur)).toBe('Cette réduction a déjà été traitée.');
    });

    it("garde le message d'axios quand la réponse n'en porte pas", () => {
        expect(messageErreurApi(erreurHttp(500, '<html>Server Error</html>'))).toBe(
            'Request failed with status code 500'
        );
    });

    it('gère une erreur réseau sans réponse', () => {
        expect(messageErreurApi({ message: 'Network Error' })).toBe('Network Error');
    });

    it('ne renvoie jamais une chaîne vide', () => {
        expect(messageErreurApi(erreurHttp(422, { message: '  ' }))).toBe(
            'Request failed with status code 422'
        );
        expect(messageErreurApi({})).toBe('Une erreur est survenue.');
    });
});

describe('estAbonnementExpire', () => {
    it('reconnaît le 403 du middleware CheckAbonnement', () => {
        const erreur = erreurHttp(403, {
            success: false,
            message: 'Accès refusé. Votre abonnement a expiré.',
        });

        expect(estAbonnementExpire(erreur)).toBe(true);
    });

    // Un 403 de permission (eperm) ou d'entreprise ne doit pas bloquer toute l'app.
    it("ignore les autres refus d'accès", () => {
        expect(estAbonnementExpire(erreurHttp(403, { message: 'Accès non autorisé à cette entreprise' }))).toBe(
            false
        );
        expect(
            estAbonnementExpire(erreurHttp(403, { message: "Vous n'avez pas la permission : update-commandes" }))
        ).toBe(false);
    });

    it('ignore un statut autre que 403', () => {
        expect(estAbonnementExpire(erreurHttp(422, { message: 'Abonnement invalide' }))).toBe(false);
        expect(estAbonnementExpire({ message: 'Network Error' })).toBe(false);
    });
});
