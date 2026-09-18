import { CartPanel } from '@/components/caisse/CartPanel';
import { ProductCard } from '@/components/caisse/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Colors } from '@/constants/Colors';
import referenceService from '@/services/referenceService';
import { useCartStore } from '@/store/cartStore';
import { useAppTheme } from '@/store/themeStore';
import { Reference, Taille } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CaisseScreen() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const itemCount = useCartStore((s) => s.getItemCount());
  const clientId = useCartStore((s) => s.clientId);
  const clientNom = useCartStore((s) => s.clientNom);
  const theme = useAppTheme();

  // Size picker state
  const [sizePickerRef, setSizePickerRef] = useState<Reference | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Recherche et pagination **serveur** : le catalogue d'une boutique dépasse
  // vite les 50 références d'une page, et filtrer en local ne voyait que la
  // première page — un article au-delà était introuvable depuis la caisse.
  const {
    data,
    isLoading,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['products', debouncedSearch],
    queryFn: ({ pageParam }) =>
      referenceService
        .listForEntreprise(pageParam, debouncedSearch || undefined)
        .then((r: any) => r.datas ?? r.data ?? r),
    initialPageParam: 1,
    getNextPageParam: (lastPage: any) => {
      const current = lastPage?.current_page ?? 1;
      const last = lastPage?.last_page ?? 1;
      return current < last ? current + 1 : undefined;
    },
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const products: Reference[] = useMemo(
    () => (data?.pages ?? []).flatMap((page: any) => page?.data ?? []),
    [data]
  );

  const handleProductPress = (product: Reference) => {
    const tailles: Taille[] = product.pivot?.tailles ?? [];
    if (tailles.length > 0) {
      // Show size picker
      setSizePickerRef(product);
    } else {
      // No sizes → add directly
      addItem(product);
    }
  };

  const handleSelectTaille = (taille: Taille) => {
    if (sizePickerRef) {
      addItem(sizePickerRef, taille);
      setSizePickerRef(null);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Client rattaché à la vente : détermine la grille tarifaire côté serveur */}
      <TouchableOpacity
        style={styles.clientBar}
        onPress={() => router.push('/modal/client-picker' as any)}
        activeOpacity={0.7}
      >
        <Ionicons
          name={clientId ? 'person' : 'person-outline'}
          size={16}
          color={clientId ? theme.brand[500] : Colors.gray[400]}
        />
        <Text style={styles.clientBarLabel}>Client</Text>
        <Text
          style={[styles.clientBarValue, clientId ? { color: theme.brand[600] } : null]}
          numberOfLines={1}
        >
          {clientId ? clientNom || 'Client enregistré' : 'Comptoir'}
        </Text>
        <Ionicons name="chevron-forward" size={16} color={Colors.gray[400]} />
      </TouchableOpacity>

      {/* Search Bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchInput}>
          <Ionicons name="search-outline" size={18} color={Colors.gray[400]} />
          <TextInput
            style={styles.input}
            placeholder="Rechercher un produit..."
            placeholderTextColor={Colors.gray[400]}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons
                name="close-circle"
                size={16}
                color={Colors.gray[400]}
              />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.scanBtn, { backgroundColor: theme.brand[500] }]}
          onPress={() => router.push('/modal/scanner')}
        >
          <Ionicons name="scan-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Product List */}
      {error ? (
        <View style={styles.center}>
          <Ionicons name="warning-outline" size={48} color={theme.brand[500]} />
          <Text style={[styles.loadingText, { color: theme.brand[500], marginTop: 10, textAlign: 'center', paddingHorizontal: 20 }]}>
            Erreur lors du chargement : {error instanceof Error ? error.message : JSON.stringify(error)}
          </Text>
        </View>
      ) : isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.brand[500]} />
          <Text style={styles.loadingText}>Chargement des produits...</Text>
        </View>
      ) : (
        <FlatList
          data={products}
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
            <ProductCard
              product={item}
              onPress={handleProductPress}
            />
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={() => (
            <EmptyState
              icon="search"
              title="Aucun produit trouvé"
              hint={
                debouncedSearch
                  ? `Aucune référence ne correspond à « ${debouncedSearch} ».`
                  : "Le catalogue de cette entreprise est vide."
              }
            />
          )}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Floating Cart Button */}
      {itemCount > 0 && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.brand[500], shadowColor: theme.brand[500] }]}
          onPress={() => setCartOpen(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="cart" size={24} color="#fff" />
          <View style={styles.fabBadge}>
            <Text style={[styles.fabBadgeText, { color: theme.brand[500] }]}>{itemCount}</Text>
          </View>
          <Text style={styles.fabText}>Voir le panier</Text>
        </TouchableOpacity>
      )}

      <CartPanel
        visible={cartOpen}
        onClose={() => setCartOpen(false)}
      />

      {/* Size Picker Modal */}
      <Modal
        visible={!!sizePickerRef}
        transparent
        animationType="slide"
        onRequestClose={() => setSizePickerRef(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSizePickerRef(null)}
        >
          <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Choisir la taille</Text>
            <Text style={styles.modalSubtitle}>
              {sizePickerRef?.produit?.name} — {sizePickerRef?.reference}
            </Text>
            <View style={styles.tailleGrid}>
              {(sizePickerRef?.pivot?.tailles ?? []).map((t) => (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    styles.tailleBtn,
                    { borderColor: theme.brand[300] },
                    t.quantite <= 0 && styles.tailleBtnDisabled,
                  ]}
                  onPress={() => t.quantite > 0 && handleSelectTaille(t)}
                  disabled={t.quantite <= 0}
                >
                  <Text style={[styles.tailleName, t.quantite <= 0 && { color: Colors.gray[400] }]}>
                    {t.taille?.libelle ?? `#${t.id}`}
                  </Text>
                  <Text style={[
                    styles.tailleStock,
                    t.quantite <= 0 ? { color: Colors.error[500] } : { color: Colors.success[600] }
                  ]}>
                    {t.quantite <= 0 ? 'Épuisé' : `Stock: ${t.quantite}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={styles.modalCancel}
              onPress={() => setSizePickerRef(null)}
            >
              <Text style={styles.modalCancelText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  clientBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  clientBarLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: Colors.gray[500],
  },
  clientBarValue: {
    flex: 1,
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
    color: Colors.gray[700],
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  searchInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[100],
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  input: {
    flex: 1,
    height: 42,
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: Colors.gray[800],
  },
  scanBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  footerLoader: { paddingVertical: 16 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 60,
  },
  loadingText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    color: Colors.gray[500],
  },
  fab: {
    position: 'absolute',
    bottom: 16,
    left: 20,
    right: 20,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabBadge: {
    backgroundColor: '#fff',
    borderRadius: 12,
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  fabBadgeText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
  },
  fabText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 15,
    color: '#fff',
  },
  // Size Picker Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray[300],
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  modalSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    color: Colors.gray[500],
    marginBottom: 16,
  },
  tailleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tailleBtn: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    minWidth: 80,
  },
  tailleBtnDisabled: {
    opacity: 0.45,
    borderColor: Colors.gray[200],
  },
  tailleName: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 15,
    color: Colors.gray[800],
  },
  tailleStock: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  modalCancel: {
    marginTop: 20,
    alignItems: 'center',
    paddingVertical: 10,
  },
  modalCancelText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 15,
    color: Colors.gray[500],
  },
});
