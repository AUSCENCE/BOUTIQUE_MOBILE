import { TypeClient } from '@/types';
import { ApiEnvelope, api, getEntrepriseId, unwrap } from './api';

/**
 * Types de client de l'entreprise.
 *
 * Ce n'est pas un simple libellé : le type de client sélectionne la grille
 * tarifaire appliquée par le pricing engine du backend
 * (CommandeTools::addLines) — un client sans type est facturé au prix de base.
 */
const typeClientService = {
    /** GET /entreprises/{id}/type_clients */
    async list(): Promise<TypeClient[]> {
        const response = await api.get<ApiEnvelope<any>>(`/entreprises/${getEntrepriseId()}/type_clients`);
        const datas = unwrap(response.data);
        // Selon les contrôleurs, la liste arrive paginée ou à plat.
        return (datas?.data ?? datas ?? []) as TypeClient[];
    },
};

export default typeClientService;
