import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import { useCartStore } from '@/store/cartStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { CartItemRow } from './CartItemRow';

interface CartPanelProps {
    visible: boolean;
    onClose: () => void;
}

export function CartPanel({ visible, onClose }: CartPanelProps) {
    const { items, clearCart, getTotal, getItemCount, clientId, clientNom } = useCartStore();

    const total = getTotal();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const handlePay = () => {
        onClose();
        router.push('/modal/paiement');
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            onRequestClose={onClose}
        >
            <TouchableOpacity style={styles.overlay} onPress={onClose} />
            <View style={styles.panel}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>
                        🛒 Panier ({getItemCount()} article{getItemCount() > 1 ? 's' : ''})
                    </Text>
                    <TouchableOpacity onPress={onClose}>
                        <Ionicons name="close" size={24} color={Colors.gray[600]} />
                    </TouchableOpacity>
                </View>

                {items.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="cart-outline" size={60} color={Colors.gray[300]} />
                        <Text style={styles.emptyText}>Le panier est vide</Text>
                    </View>
                ) : (
                    <>
                        <ScrollView
                            style={styles.list}
                            showsVerticalScrollIndicator={false}
                        >
                            {items.map((item) => (
                                <CartItemRow key={`${item.reference_id}-${item.taille_id ?? 'none'}`} item={item} />
                            ))}
                        </ScrollView>

                        {/* Summary */}
                        <View style={styles.summary}>
                            <View style={[styles.summaryRow, styles.totalRow]}>
                                <Text style={styles.totalLabel}>Total</Text>
                                <Text style={[styles.totalValue, { color: theme.brand[500] }]}>
                                    {total.toLocaleString('fr-FR')} {currency}
                                </Text>
                            </View>

                            {/* Le pricing engine du backend peut appliquer une grille tarifaire
                                propre au type de client : le total ci-dessus reste une estimation. */}
                            {clientId ? (
                                <Text style={styles.tarifNote}>
                                    Tarif « {clientNom || 'client enregistré'} » appliqué au moment de l&apos;encaissement.
                                </Text>
                            ) : null}

                            {/* Actions */}
                            <View style={styles.actions}>
                                <TouchableOpacity
                                    style={styles.actionBtn}
                                    onPress={() => {
                                        onClose();
                                        router.push('/modal/client-picker' as any);
                                    }}
                                >
                                    <Ionicons
                                        name="person-outline"
                                        size={18}
                                        color={Colors.gray[600]}
                                    />
                                    <Text style={[styles.actionText, { color: Colors.gray[600] }]}>
                                        {clientId ? 'Changer de client' : 'Associer un client'}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.actionBtn}
                                    onPress={() => clearCart()}
                                >
                                    <Ionicons
                                        name="trash-outline"
                                        size={18}
                                        color={Colors.error[500]}
                                    />
                                    <Text style={[styles.actionText, { color: Colors.error[500] }]}>
                                        Vider
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            <Button
                                title={`Encaisser • ${total.toLocaleString('fr-FR')} ${currency}`}
                                onPress={handlePay}
                                size="lg"
                            />
                        </View>
                    </>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    panel: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '80%',
        paddingBottom: 30,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.gray[100],
    },
    headerTitle: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 17,
        color: Colors.gray[800],
    },
    list: {
        paddingHorizontal: 20,
        maxHeight: 280,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 50,
        gap: 12,
    },
    emptyText: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 15,
        color: Colors.gray[400],
    },
    summary: {
        paddingHorizontal: 20,
        paddingTop: 12,
        gap: 8,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    tarifNote: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 12,
        color: Colors.gray[500],
        marginTop: -2,
        marginBottom: 4,
    },
    totalRow: {
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: Colors.gray[200],
        marginBottom: 4,
    },
    totalLabel: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 17,
        color: Colors.gray[900],
    },
    totalValue: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 20,
    },
    actions: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 8,
    },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: Colors.gray[50],
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    actionText: {
        fontFamily: 'Outfit_500Medium',
        fontSize: 13,
    },
});
