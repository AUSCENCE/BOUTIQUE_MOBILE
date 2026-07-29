import { Colors } from '@/constants/Colors';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Reference } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface ProductCardProps {
    product: Reference;
    onPress: (product: Reference) => void;
}

export function ProductCard({ product, onPress }: ProductCardProps) {
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);
    const stock = product.pivot?.stock ?? 0;
    const isOutOfStock = stock <= 0;
    const imgUrl = product.image_url || product.image;

    return (
        <TouchableOpacity
            style={[styles.card, isOutOfStock && styles.cardDisabled]}
            onPress={() => !isOutOfStock && onPress(product)}
            activeOpacity={0.75}
            disabled={isOutOfStock}
        >
            <View style={styles.imageContainer}>
                {imgUrl ? (
                    <Image source={{ uri: imgUrl }} style={styles.image} />
                ) : (
                    <View style={styles.imagePlaceholder}>
                        <Ionicons name="cube-outline" size={30} color={Colors.gray[300]} />
                    </View>
                )}
                {isOutOfStock && (
                    <View style={styles.outOfStockOverlay}>
                        <Text style={styles.outOfStockText}>Épuisé</Text>
                    </View>
                )}
            </View>
            <View style={styles.info}>
                {product.marque?.name && (
                    <Text style={styles.marque}>{product.marque.name}</Text>
                )}
                <Text style={styles.name} numberOfLines={2}>
                    {product.produit?.name || 'Inconnu'}
                    {product.modele ? ` — ${product.modele}` : ''}
                </Text>
                {product.produit?.categorie && (
                    <Text style={styles.categorie}>{product.produit.categorie.name}</Text>
                )}
                <Text style={[styles.prix, { color: theme.brand[500] }]}>
                    {toNumber(product.pivot?.prix_vente).toLocaleString('fr-FR')} {currency}
                </Text>
                <Text
                    style={[
                        styles.stock,
                        stock <= 5 && stock > 0 && { color: Colors.warning[600] },
                        isOutOfStock && { color: Colors.error[500] },
                    ]}
                >
                    Stock: {stock}
                </Text>
            </View>
            <View style={styles.addBtn}>
                <Ionicons name="add-circle" size={28} color={theme.brand[500]} />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.07,
        shadowRadius: 4,
        elevation: 2,
        gap: 10,
    },
    cardDisabled: {
        opacity: 0.55,
    },
    imageContainer: {
        position: 'relative',
        borderRadius: 10,
        overflow: 'hidden',
    },
    image: {
        width: 60,
        height: 60,
        borderRadius: 10,
        backgroundColor: Colors.gray[100],
    },
    imagePlaceholder: {
        width: 60,
        height: 60,
        borderRadius: 10,
        backgroundColor: Colors.gray[100],
        alignItems: 'center',
        justifyContent: 'center',
    },
    outOfStockOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 10,
    },
    outOfStockText: {
        color: '#fff',
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 10,
    },
    info: {
        flex: 1,
    },
    marque: {
        fontFamily: 'Outfit_500Medium',
        fontSize: 11,
        color: Colors.gray[500],
        textTransform: 'uppercase',
    },
    name: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 14,
        color: Colors.gray[800],
        marginTop: 1,
    },
    categorie: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 12,
        color: Colors.gray[500],
        marginTop: 1,
    },
    prix: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 15,
        marginTop: 4,
    },
    stock: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 11,
        color: Colors.success[600],
        marginTop: 2,
    },
    addBtn: {
        padding: 2,
    },
});
