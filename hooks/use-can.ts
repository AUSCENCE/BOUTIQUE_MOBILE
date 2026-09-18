import authService from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { useEffect } from 'react';

/**
 * Gating d'interface par permission entreprise.
 *
 * Sert uniquement à **masquer** ce que l'utilisateur ne peut pas faire, pour lui
 * éviter un 403 après coup. L'autorisation réelle reste côté backend
 * (middleware `eperm:`) : ne jamais s'appuyer là-dessus pour de la sécurité.
 *
 * ```tsx
 * const peutValider = useCan('validate-reductions');
 * ```
 */
export function useCan(permission: string): boolean {
    return useAuthStore((s) => s.permissions.includes(permission));
}

/** Variante pour plusieurs permissions à la fois (évite un hook par permission). */
export function useCanAll(...permissions: string[]): Record<string, boolean> {
    const granted = useAuthStore((s) => s.permissions);
    return permissions.reduce<Record<string, boolean>>((acc, p) => {
        acc[p] = granted.includes(p);
        return acc;
    }, {});
}

/**
 * Recharge les permissions de l'entreprise courante.
 *
 * À monter une seule fois (racine de l'app) : les permissions sont persistées,
 * donc l'UI est correcte dès le démarrage et ce rafraîchissement ne fait que
 * rattraper un changement de rôle décidé entre-temps sur le back-office web.
 */
export function useSyncPermissions() {
    const entrepriseId = useAuthStore((s) => s.currentEntrepriseId);
    const token = useAuthStore((s) => s.token);
    const setPermissions = useAuthStore((s) => s.setPermissions);

    useEffect(() => {
        if (!token || !entrepriseId) return;
        let annule = false;

        authService
            .getPermissions(entrepriseId)
            .then((permissions) => {
                if (!annule) setPermissions(permissions);
            })
            .catch(() => {
                // Hors ligne ou endpoint indisponible : on garde les permissions
                // persistées lors de la dernière session plutôt que de tout masquer.
            });

        return () => {
            annule = true;
        };
    }, [token, entrepriseId, setPermissions]);
}
