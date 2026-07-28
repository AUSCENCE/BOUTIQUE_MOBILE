import { Colors } from '@/constants/Colors';
import clientService from '@/services/clientService';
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

export default function ClientsScreen() {
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const theme = useAppTheme();

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(t);
    }, [search]);

    const {
        data,
        isLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['clients', debouncedSearch],
        queryFn: ({ pageParam }) =>
            clientService.listByEntreprise(pageParam, debouncedSearch || undefined).then((r: any) => r.datas ?? r.data ?? r),
        initialPageParam: 1,
        getNextPageParam: (lastPage: any) => {
            const current = lastPage?.current_page ?? 1;
            const last = lastPage?.last_page ?? 1;
            return current < last ? current + 1 : undefined;
        },
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const clients: Client[] = useMemo(
        () => (data?.pages ?? []).flatMap((page: any) => page?.data ?? []),
        [data]
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color={Colors.gray[400]} />
                <TextInput
                    style={styles.input}
                    placeholder="Rechercher par nom, téléphone ou email..."
                    placeholderTextColor={Colors.gray[400]}
                    value={search}
                    onChangeText={setSearch}
                />
            </View>

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={clients}
                    keyExtractor={(item) => item.id.toString()}
                    refreshing={isRefetching}
                    onRefresh={refetch}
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
                        <TouchableOpacity
                            style={styles.card}
                            activeOpacity={0.8}
                            onPress={() => router.push({ pathname: '/clients/[id]', params: { id: item.id } })}
                        >
                            <View style={[styles.avatar, { backgroundColor: theme.brand[50] }]}>
                                <Ionicons name="person" size={20} color={theme.brand[500]} />
                            </View>
                            <View style={styles.info}>
                                <Text style={styles.name} numberOfLines={1}>{item.nom || 'Client sans nom'}</Text>
                                <Text style={styles.phone}>{item.telephone}</Text>
                                {item.type_client?.nom && (
                                    <Text style={styles.type}>{item.type_client.nom}</Text>
                                )}
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={Colors.gray[400]} />
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Ionicons name="people-outline" size={48} color={Colors.gray[300]} />
                            <Text style={styles.emptyText}>Aucun client trouvé</Text>
                        </View>
                    )}
                />
            )}

            <TouchableOpacity
                style={[styles.fab, { backgroundColor: theme.brand[500] }]}
                onPress={() => router.push('/modal/client-form')}
                activeOpacity={0.85}
            >
                <Ionicons name="add" size={28} color="#fff" />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 12,
        marginBottom: 8,
        borderRadius: 10,
        paddingHorizontal: 12,
        gap: 8,
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    input: {
        flex: 1, height: 42,
        fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[800],
    },
    list: { padding: 16, paddingTop: 4, paddingBottom: 90 },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        gap: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    avatar: {
        width: 42, height: 42, borderRadius: 21,
        alignItems: 'center', justifyContent: 'center',
    },
    info: { flex: 1 },
    name: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[800] },
    phone: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], marginTop: 1 },
    type: { fontFamily: 'Outfit_500Medium', fontSize: 11, color: Colors.gray[400], marginTop: 1 },
    footerLoader: { paddingVertical: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 15, color: Colors.gray[400] },
    fab: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
});
