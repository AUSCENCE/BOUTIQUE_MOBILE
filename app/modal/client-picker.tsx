import { EmptyState } from '@/components/ui/EmptyState';
import { Colors } from '@/constants/Colors';
import clientService from '@/services/clientService';
import { useCartStore } from '@/store/cartStore';
import { useAppTheme } from '@/store/themeStore';
import { Client } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Rattache un client enregistré à la vente en cours.
 *
 * Ce n'est pas cosmétique : le `client_id` transmis fait basculer le backend sur
 * la grille tarifaire du type de client, donc les prix affichés au panier ne sont
 * plus qu'une estimation — le montant final vient du serveur (cf. modal/paiement).
 */
export default function ClientPickerModal() {
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const setClient = useCartStore((s) => s.setClient);
    const clientId = useCartStore((s) => s.clientId);
    const theme = useAppTheme();

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(t);
    }, [search]);

    const {
        data,
        isLoading,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['clients', debouncedSearch],
        queryFn: ({ pageParam }) => clientService.listByEntreprise(pageParam, debouncedSearch || undefined),
        initialPageParam: 1,
        getNextPageParam: (lastPage) =>
            lastPage.current_page < lastPage.last_page ? lastPage.current_page + 1 : undefined,
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const clients: Client[] = useMemo(
        () => (data?.pages ?? []).flatMap((page) => page?.data ?? []),
        [data]
    );

    const choisir = (client: Client | null) => {
        setClient(client);
        router.back();
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color={Colors.gray[400]} />
                <TextInput
                    style={styles.input}
                    placeholder="Nom, téléphone ou email..."
                    placeholderTextColor={Colors.gray[400]}
                    value={search}
                    onChangeText={setSearch}
                    autoFocus
                />
            </View>

            {/* Vente au comptoir : aucun client rattaché, prix de base */}
            <TouchableOpacity style={styles.comptoirRow} onPress={() => choisir(null)} activeOpacity={0.7}>
                <View style={[styles.avatar, { backgroundColor: Colors.gray[100] }]}>
                    <Ionicons name="storefront-outline" size={18} color={Colors.gray[500]} />
                </View>
                <View style={styles.rowInfo}>
                    <Text style={styles.rowName}>Client comptoir</Text>
                    <Text style={styles.rowMeta}>Vente anonyme, tarif de base</Text>
                </View>
                {!clientId && <Ionicons name="checkmark-circle" size={22} color={theme.brand[500]} />}
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.newBtn}
                onPress={() => router.push('/modal/client-form' as any)}
                activeOpacity={0.7}
            >
                <Ionicons name="add-circle-outline" size={20} color={theme.brand[500]} />
                <Text style={[styles.newBtnText, { color: theme.brand[500] }]}>Nouveau client</Text>
            </TouchableOpacity>

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={clients}
                    keyExtractor={(item) => item.id}
                    onEndReached={() => {
                        if (hasNextPage && !isFetchingNextPage) fetchNextPage();
                    }}
                    onEndReachedThreshold={0.4}
                    ListFooterComponent={
                        isFetchingNextPage ? (
                            <ActivityIndicator style={styles.footerLoader} size="small" color={theme.brand[500]} />
                        ) : null
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity style={styles.row} onPress={() => choisir(item)} activeOpacity={0.7}>
                            <View style={[styles.avatar, { backgroundColor: theme.brand[50] }]}>
                                <Ionicons name="person" size={18} color={theme.brand[500]} />
                            </View>
                            <View style={styles.rowInfo}>
                                <Text style={styles.rowName}>{item.nom || 'Client sans nom'}</Text>
                                <Text style={styles.rowMeta}>
                                    {item.telephone}
                                    {item.type_client?.nom ? ` • ${item.type_client.nom}` : ''}
                                </Text>
                            </View>
                            {clientId === item.id && (
                                <Ionicons name="checkmark-circle" size={22} color={theme.brand[500]} />
                            )}
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <EmptyState
                            icon="people-outline"
                            title="Aucun client trouvé"
                            hint="Créez-le depuis « Nouveau client » pour l'associer à cette vente."
                        />
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        margin: 16,
        marginBottom: 8,
        borderRadius: 10,
        paddingHorizontal: 12,
        gap: 8,
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    input: {
        flex: 1,
        height: 42,
        fontFamily: 'Outfit_400Regular',
        fontSize: 14,
        color: Colors.gray[800],
    },
    comptoirRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#fff',
        marginHorizontal: 16,
        borderRadius: 12,
        padding: 12,
    },
    newBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginHorizontal: 16,
        marginTop: 10,
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: Colors.gray[300],
    },
    newBtnText: { fontFamily: 'Outfit_600SemiBold', fontSize: 14 },
    list: { padding: 16, paddingTop: 10, gap: 8 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
    },
    avatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rowInfo: { flex: 1 },
    rowName: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[800] },
    rowMeta: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], marginTop: 1 },
    footerLoader: { paddingVertical: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
