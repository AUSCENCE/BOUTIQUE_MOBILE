import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import referenceService from '@/services/referenceService';
import { useCartStore } from '@/store/cartStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function ScannerModal() {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const { addItem } = useCartStore();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);
    const cooldownRef = useRef(false);

    const handleBarCodeScanned = async ({ data }: { data: string }) => {
        if (cooldownRef.current) return;
        cooldownRef.current = true;
        setScanned(true);

        try {
            const res = await referenceService.searchByCode(data);
            const product = res.datas ?? res.data ?? res;

            if (product) {
                addItem(product);
                const productName = product.produit?.name || product.reference || 'Produit';
                const productPrice = toNumber(product.pivot?.prix_vente);
                Alert.alert(
                    '✅ Produit ajouté',
                    `${productName}\n${productPrice.toLocaleString('fr-FR')} ${currency}`,
                    [
                        {
                            text: 'Scanner encore',
                            onPress: () => {
                                setScanned(false);
                                setTimeout(() => { cooldownRef.current = false; }, 1000);
                            },
                        },
                        { text: 'Retour au panier', onPress: () => router.back() },
                    ]
                );
            } else {
                Alert.alert('Produit non trouvé', `Code : ${data}`, [
                    {
                        text: 'Scanner encore',
                        onPress: () => {
                            setScanned(false);
                            setTimeout(() => { cooldownRef.current = false; }, 1000);
                        },
                    },
                    { text: 'Fermer', onPress: () => router.back() },
                ]);
            }
        } catch {
            // Dev/offline fallback
            Alert.alert(
                '📦 Demo Scanner',
                `Code scanné : ${data}\n(Connectez votre API pour récupérer les produits réels)`,
                [
                    {
                        text: 'Scanner encore',
                        onPress: () => {
                            setScanned(false);
                            setTimeout(() => { cooldownRef.current = false; }, 1000);
                        },
                    },
                    { text: 'Fermer', onPress: () => router.back() },
                ]
            );
        }
    };

    if (!permission) return null;

    if (!permission.granted) {
        return (
            <View style={styles.permContainer}>
                <Ionicons name="camera-outline" size={60} color={Colors.gray[300]} />
                <Text style={styles.permText}>Accès à la caméra requis pour scanner les codes QR et codes-barres.</Text>
                <Button title="Autoriser la caméra" onPress={requestPermission} />
                <Button title="Fermer" variant="outline" onPress={() => router.back()} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView
                style={styles.camera}
                facing="back"
                onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39'] }}
            >
                {/* Close button */}
                <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
                    <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>

                {/* Viewfinder */}
                <View style={[styles.overlay, { borderColor: theme.brand[500] }]}>
                    <View style={styles.finder}>
                        <View style={[styles.corner, styles.cornerTL, { borderColor: theme.brand[500] }]} />
                        <View style={[styles.corner, styles.cornerTR, { borderColor: theme.brand[500] }]} />
                        <View style={[styles.corner, styles.cornerBL, { borderColor: theme.brand[500] }]} />
                        <View style={[styles.corner, styles.cornerBR, { borderColor: theme.brand[500] }]} />
                    </View>
                    <Text style={styles.hint}>
                        {scanned ? 'Traitement...' : 'Pointez vers un code QR ou code-barres'}
                    </Text>
                </View>
            </CameraView>
        </View>
    );
}

const CORNER_SIZE = 24;
const CORNER_WIDTH = 3;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000' },
    camera: { flex: 1 },
    closeBtn: {
        position: 'absolute',
        top: 50,
        right: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
        padding: 8,
        zIndex: 10,
    },
    overlay: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 24,
    },
    finder: {
        width: 240,
        height: 240,
        position: 'relative',
    },
    corner: {
        position: 'absolute',
        width: CORNER_SIZE,
        height: CORNER_SIZE,
    },
    cornerTL: { top: 0, left: 0, borderTopWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH, borderTopLeftRadius: 4 },
    cornerTR: { top: 0, right: 0, borderTopWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH, borderTopRightRadius: 4 },
    cornerBL: { bottom: 0, left: 0, borderBottomWidth: CORNER_WIDTH, borderLeftWidth: CORNER_WIDTH, borderBottomLeftRadius: 4 },
    cornerBR: { bottom: 0, right: 0, borderBottomWidth: CORNER_WIDTH, borderRightWidth: CORNER_WIDTH, borderBottomRightRadius: 4 },
    hint: {
        color: '#fff',
        fontFamily: 'Outfit_400Regular',
        fontSize: 14,
        textAlign: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
    },
    permContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        gap: 16,
        backgroundColor: Colors.gray[50],
    },
    permText: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 15,
        color: Colors.gray[600],
        textAlign: 'center',
        lineHeight: 22,
    },
});
