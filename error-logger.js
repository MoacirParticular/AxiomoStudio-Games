/**
 * Axioma Studios — Universal Error Logger
 * Captura erros de runtime e envia para Firestore (errorLogs collection).
 * Incluir DEPOIS do Firebase SDK compat:
 *   <script src="/error-logger.js"></script>
 *
 * Nao quebra nada se Firebase nao estiver carregado.
 * Rate limit: max 10 erros/minuto por produto.
 */
(function () {
  'use strict';

  // ── Rate limit ──────────────────────────────────────────────
  var MAX_ERRORS_PER_MINUTE = 10;
  var _errorCount = 0;
  var _rateLimitReset = Date.now() + 60000;

  function isRateLimited() {
    var now = Date.now();
    if (now > _rateLimitReset) {
      _errorCount = 0;
      _rateLimitReset = now + 60000;
    }
    _errorCount++;
    return _errorCount > MAX_ERRORS_PER_MINUTE;
  }

  // ── Product detection ───────────────────────────────────────
  var HOST_MAP = {
    'axiomstudio-invest.web.app': 'invest',
    'juntos-com-saude.web.app': 'juntoscomsaude',
    'axiomstudio-voltaqueganha.web.app': 'voltaqueganha',
    'axiomstudio-pet.web.app': 'pet',
    'axiomstudio-shop.web.app': 'shop',
    'axiomstudio-snapi.web.app': 'snapi',
    'axiomstudio-plantel.web.app': 'plantel',
    'dapraatenderagora.web.app': 'dpaa',
    'axiomstudio-flowbot.web.app': 'flowbot',
    'axiomstudio-games.web.app': 'games',
    'axioma-my-real-ai.web.app': 'myrealai',
    'axioma-postei.web.app': 'postei'
  };

  function detectProduct() {
    // Prioridade 1: variavel global definida pelo produto
    if (window.APP_PRODUCT) return window.APP_PRODUCT;

    var host = window.location.hostname;

    // localhost
    if (host === 'localhost' || host === '127.0.0.1') return 'dev-local';

    // Mapa direto
    if (HOST_MAP[host]) return HOST_MAP[host];

    // axiomstudiofinal — diferenciar por path
    if (host === 'axiomstudiofinal.web.app') {
      var path = window.location.pathname.toLowerCase();
      if (path.indexOf('/admin-dev') === 0) return 'studiohub';
      if (path.indexOf('/hub') === 0) return 'studiohub';
      return 'dapramarcar';
    }

    return host || 'unknown';
  }

  // ── Helpers ─────────────────────────────────────────────────
  function truncate(str, max) {
    if (!str) return '';
    str = String(str);
    return str.length > max ? str.substring(0, max) : str;
  }

  function getUid() {
    try {
      var user = firebase.auth().currentUser;
      return user ? user.uid : null;
    } catch (_) {
      return null;
    }
  }

  function getDb() {
    try {
      return firebase.firestore();
    } catch (_) {
      return null;
    }
  }

  // Filtra erros de extensions e scripts de terceiros
  function shouldIgnore(message, source) {
    if (!message) message = '';
    if (!source) source = '';
    var msg = String(message).toLowerCase();
    var src = String(source).toLowerCase();

    // Chrome extensions
    if (src.indexOf('chrome-extension://') !== -1) return true;
    if (src.indexOf('moz-extension://') !== -1) return true;
    if (src.indexOf('safari-extension://') !== -1) return true;

    // Scripts de terceiros comuns
    if (src.indexOf('googletagmanager.com') !== -1) return true;
    if (src.indexOf('google-analytics.com') !== -1) return true;
    if (src.indexOf('facebook.net') !== -1) return true;
    if (src.indexOf('doubleclick.net') !== -1) return true;
    if (src.indexOf('hotjar.com') !== -1) return true;

    // Erros genericos de extensoes
    if (msg.indexOf('script error') !== -1 && src === '') return true;
    if (msg.indexOf('resizeobserver loop') !== -1) return true;

    return false;
  }

  // ── Send to Firestore ───────────────────────────────────────
  function sendError(data) {
    if (isRateLimited()) return;

    var db = getDb();
    if (!db) return;

    var doc = {
      product: detectProduct(),
      version: window.APP_VERSION ? String(window.APP_VERSION) : '',
      error: truncate(data.error, 500),
      stack: truncate(data.stack, 500),
      url: truncate(window.location.href, 500),
      line: data.line || 0,
      col: data.col || 0,
      source: data.source || 'unknown',
      userAgent: truncate(navigator.userAgent, 200),
      timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      uid: getUid()
    };

    db.collection('errorLogs').add(doc).catch(function () {
      // Silencioso — nao propagar erro do logger
    });
  }

  // ── window.onerror ──────────────────────────────────────────
  var _prevOnError = window.onerror;

  window.onerror = function (message, source, line, col, errorObj) {
    if (!shouldIgnore(message, source)) {
      sendError({
        error: message,
        stack: errorObj && errorObj.stack ? errorObj.stack : '',
        line: line,
        col: col,
        source: 'onerror'
      });
    }

    // Chamar handler anterior se existir
    if (typeof _prevOnError === 'function') {
      return _prevOnError.apply(this, arguments);
    }
    return false;
  };

  // ── unhandledrejection ──────────────────────────────────────
  window.addEventListener('unhandledrejection', function (event) {
    var reason = event.reason;
    var message = '';
    var stack = '';

    if (reason instanceof Error) {
      message = reason.message;
      stack = reason.stack || '';
    } else if (reason) {
      message = String(reason);
    }

    if (!shouldIgnore(message, '')) {
      sendError({
        error: message,
        stack: stack,
        line: 0,
        col: 0,
        source: 'unhandledrejection'
      });
    }
  });

  // ── console.error interceptor ───────────────────────────────
  var _origConsoleError = console.error;

  console.error = function () {
    // Montar mensagem a partir dos argumentos
    var parts = [];
    for (var i = 0; i < arguments.length; i++) {
      var arg = arguments[i];
      if (arg instanceof Error) {
        parts.push(arg.message);
        if (arg.stack) {
          sendError({
            error: arg.message,
            stack: arg.stack,
            line: 0,
            col: 0,
            source: 'console.error'
          });
          _origConsoleError.apply(console, arguments);
          return;
        }
      } else {
        parts.push(String(arg));
      }
    }

    var message = parts.join(' ');
    if (!shouldIgnore(message, '')) {
      sendError({
        error: message,
        stack: '',
        line: 0,
        col: 0,
        source: 'console.error'
      });
    }

    // Sempre chamar o console.error original
    _origConsoleError.apply(console, arguments);
  };
})();
