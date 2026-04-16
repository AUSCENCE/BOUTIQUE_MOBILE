import { Colors } from '@/constants/Colors';
import { useCartStore } from '@/store/cartStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { CartItem as CartItemType } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface CartItemProps {
    item: CartItemType;
}

export function CartItemRow({ item }: CartItemProps) {
    const { updateQuantite } = useCartStore();
    const theme = useAppTheme();
    const currency = useThemeStore((s) => s.currency);

    return (
        <View style={styles.row}>
            <View style={styles.info}>
                <Text style={styles.name} numberOfLines={1}>
                    {item.produit_nom} {item.taille_nom ? `— ${item.taille_nom}` : ''}
                </Text>
                <Text style={styles.prix}>
                    {item.prix_unitaire.toLocaleString('fr-FR')} {currency} × {item.quantite}
                </Text>
            </View>
            <View style={styles.controls}>
                <TouchableOpacity
                    style={styles.btn}
                    onPress={() => updateQuantite(item.reference_id, item.quantite - 1, item.taille_id)}
                >
                    <Ionicons
                        name={item.quantite === 1 ? 'trash-outline' : 'remove'}
                        size={16}
                        color={item.quantite === 1 ? Colors.error[500] : Colors.gray[600]}
                    />
                </TouchableOpacity>
                <Text style={styles.qty}>{item.quantite}</Text>
                <TouchableOpacity
                    style={styles.btn}
                    onPress={() => updateQuantite(item.reference_id, item.quantite + 1, item.taille_id)}
                >
                    <Ionicons name="add" size={16} color={theme.brand[500]} />
                </TouchableOpacity>
            </View>
            <Text style={[styles.total, { color: theme.brand[600] }]}>
                {(item.prix_unitaire * item.quantite).toLocaleString('fr-FR')}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: Colors.gray[100],
        gap: 8,
    },
    info: {
        flex: 1,
    },
    name: {
        fontFamily: 'Outfit_500Medium',
        fontSize: 13,
        color: Colors.gray[800],
    },
    prix: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 12,
        color: Colors.gray[500],
        marginTop: 2,
    },
    controls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: Colors.gray[100],
        borderRadius: 8,
        padding: 4,
    },
    btn: {
        width: 28,
        height: 28,
        borderRadius: 6,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    qty: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 14,
        color: Colors.gray[800],
        minWidth: 24,
        textAlign: 'center',
    },
    total: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 14,
        minWidth: 65,
        textAlign: 'right',
    },
});
