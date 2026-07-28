export interface KkiapayWidgetOptions {
    amount: number;
    publicKey: string;
    sandbox: boolean;
    phone?: string;
    email?: string;
}

// Prevents the JSON payload from breaking out of the inline <script> tag.
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

/**
 * Builds a standalone HTML page embedding KKiaPay's widget script (k.js).
 * There is no official React Native SDK, so this is loaded in a WebView and
 * bridges the widget's `success`/`failed`/close events back to RN via
 * `window.ReactNativeWebView.postMessage`. Pure string builder — kept in its
 * own module (no react-native-webview import) so it stays unit-testable in
 * plain Jest without pulling in native modules.
 */
export function buildKkiapayHtml({ amount, publicKey, sandbox, phone, email }: KkiapayWidgetOptions): string {
    const options = safeJson({
        amount,
        api_key: publicKey,
        sandbox,
        phone: phone || undefined,
        email: email || undefined,
    });

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
</head>
<body style="margin:0;padding:0;background:#fff;">
<script src="https://cdn.kkiapay.me/k.js"></script>
<script>
  function post(payload) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(payload));
    }
  }
  window.onerror = function (message) {
    post({ type: 'error', message: String(message) });
  };
  function start() {
    try {
      if (typeof addKkiapayListener === 'function') {
        addKkiapayListener('success', function (r) {
          post({ type: 'success', transactionId: r && r.transactionId });
        });
        addKkiapayListener('failed', function (r) {
          post({ type: 'failed', reason: r && r.reason });
        });
      }
      if (typeof addKkiapayCloseListener === 'function') {
        addKkiapayCloseListener(function () {
          post({ type: 'close' });
        });
      }
      openKkiapayWidget(${options});
    } catch (e) {
      post({ type: 'error', message: String((e && e.message) || e) });
    }
  }
  window.addEventListener('load', start);
</script>
</body>
</html>`;
}
