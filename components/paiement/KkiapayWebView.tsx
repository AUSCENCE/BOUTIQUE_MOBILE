import { Colors } from '@/constants/Colors';
import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { buildKkiapayHtml, KkiapayWidgetOptions } from './kkiapayHtml';

export { buildKkiapayHtml } from './kkiapayHtml';
export type { KkiapayWidgetOptions } from './kkiapayHtml';

interface KkiapayWebViewProps extends KkiapayWidgetOptions {
    onSuccess: (transactionId: string) => void;
    onFailed: (reason?: string) => void;
    onClose: () => void;
}

export function KkiapayWebView({ onSuccess, onFailed, onClose, ...options }: KkiapayWebViewProps) {
    if (Platform.OS === 'web') {
        return (
            <View style={styles.webFallback}>
                <Text style={styles.webFallbackText}>
                    Le paiement Mobile Money n&apos;est pas disponible dans l&apos;aperçu web — utilisez
                    l&apos;application mobile ou le paiement en espèces.
                </Text>
            </View>
        );
    }

    const html = buildKkiapayHtml(options);
    // Gives the widget a real-looking origin instead of about:blank.
    const baseUrl = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/api\/?$/, '') || undefined;

    const handleMessage = (event: WebViewMessageEvent) => {
        try {
            const payload = JSON.parse(event.nativeEvent.data);
            switch (payload.type) {
                case 'success':
                    if (payload.transactionId) onSuccess(payload.transactionId);
                    else onFailed('Transaction sans identifiant');
                    break;
                case 'failed':
                    onFailed(payload.reason);
                    break;
                case 'close':
                    onClose();
                    break;
                case 'error':
                    onFailed(payload.message);
                    break;
            }
        } catch {
            // ignore malformed bridge messages
        }
    };

    return (
        <WebView
            source={{ html, baseUrl }}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            onMessage={handleMessage}
            startInLoadingState
            renderLoading={() => (
                <View style={styles.loading}>
                    <ActivityIndicator size="large" color={Colors.gray[400]} />
                </View>
            )}
            style={styles.webview}
        />
    );
}

const styles = StyleSheet.create({
    webview: { flex: 1, backgroundColor: '#fff' },
    loading: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
    },
    webFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    webFallbackText: {
        textAlign: 'center',
        fontFamily: 'Outfit_400Regular',
        fontSize: 14,
        color: Colors.gray[600],
    },
});
