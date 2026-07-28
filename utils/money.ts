// The Laravel backend serializes many decimal DB columns (montant_total,
// prix_vente, montant, ecart, ...) as JSON strings rather than numbers —
// they either use an explicit `decimal:2` cast (which always stringifies to
// preserve precision) or have no cast at all, in which case PDO/MySQL still
// returns DECIMAL columns as PHP strings. `Number()` coerces either shape
// safely so arithmetic (`+`) and `.toLocaleString()` behave correctly.
export const toNumber = (value: unknown): number => {
    if (typeof value === 'number') return value;
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
};
