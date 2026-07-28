import { buildKkiapayHtml } from '../kkiapayHtml';

describe('buildKkiapayHtml', () => {
    it('embeds the KKiaPay widget script', () => {
        const html = buildKkiapayHtml({ amount: 5000, publicKey: 'pk_test', sandbox: true });
        expect(html).toContain('https://cdn.kkiapay.me/k.js');
        expect(html).toContain('openKkiapayWidget(');
    });

    it('inlines the widget options as JSON', () => {
        const html = buildKkiapayHtml({
            amount: 12000,
            publicKey: 'pk_live_abc',
            sandbox: false,
            phone: '90000000',
            email: 'client@example.com',
        });
        expect(html).toContain('"amount":12000');
        expect(html).toContain('"api_key":"pk_live_abc"');
        expect(html).toContain('"sandbox":false');
        expect(html).toContain('"phone":"90000000"');
        expect(html).toContain('"email":"client@example.com"');
    });

    it('escapes "<" to prevent breaking out of the inline <script> tag', () => {
        const html = buildKkiapayHtml({ amount: 1000, publicKey: '</script><script>alert(1)</script>', sandbox: true });
        expect(html).not.toContain('</script><script>alert(1)');
        expect(html).toContain('\\u003c/script>');
    });

    it('bridges success/failed/close events to window.ReactNativeWebView.postMessage', () => {
        const html = buildKkiapayHtml({ amount: 1000, publicKey: 'pk_test', sandbox: true });
        expect(html).toContain("addKkiapayListener('success'");
        expect(html).toContain("addKkiapayListener('failed'");
        expect(html).toContain('addKkiapayCloseListener');
        expect(html).toContain('window.ReactNativeWebView.postMessage');
    });
});
