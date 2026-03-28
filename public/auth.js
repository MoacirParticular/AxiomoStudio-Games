/**
 * Axioma Games — Autenticacao Firebase
 * Exibe overlay de login com spinner de feedback visual.
 * Dispatcha 'axiom-auth-ready' ao concluir (logado ou convidado).
 */
(function () {
  'use strict';

  var FIREBASE_CONFIG = {
    apiKey: 'AIzaSyDKcUkAkv6E2uZuJYWLmgK1SaO-8M_6bjE',
    authDomain: 'axiomstudiofinal.firebaseapp.com',
    projectId: 'axiomstudiofinal',
    storageBucket: 'axiomstudiofinal.firebasestorage.app',
    messagingSenderId: '871666345052',
    appId: '1:871666345052:web:e364a5dfd07ab5cf777299'
  };

  // ── Inicializa Firebase ─────────────────────────────────────
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
  } catch (e) {
    // Firebase nao disponivel — inicia o jogo diretamente
    window.__AXIOM_USER__ = null;
    window.__AXIOM_READY__ = true;
    window.dispatchEvent(new CustomEvent('axiom-auth-ready', { detail: { user: null } }));
    return;
  }

  var auth = firebase.auth();

  // ── CSS ─────────────────────────────────────────────────────
  var css = [
    '#axiom-auth-overlay {',
    '  position: fixed; inset: 0; z-index: 10000;',
    '  background: linear-gradient(160deg, #0a1a0f 0%, #0d2b15 50%, #0a1a0f 100%);',
    '  display: none; align-items: center; justify-content: center;',
    '  font-family: Arial, sans-serif;',
    '}',
    '#axiom-auth-overlay.visible { display: flex; }',
    '.auth-card {',
    '  background: rgba(255,255,255,0.05);',
    '  border: 1px solid rgba(255,255,255,0.12);',
    '  border-radius: 16px;',
    '  padding: 40px 32px;',
    '  width: 100%; max-width: 360px;',
    '  text-align: center;',
    '  color: #fff;',
    '}',
    '.auth-logo { font-size: 13px; letter-spacing: 2px; color: #5db87a; text-transform: uppercase; margin-bottom: 6px; }',
    '.auth-title { font-size: 22px; font-weight: bold; margin-bottom: 4px; }',
    '.auth-subtitle { font-size: 13px; color: rgba(255,255,255,0.5); margin-bottom: 32px; }',
    '.auth-btn {',
    '  width: 100%; padding: 13px 20px;',
    '  border: none; border-radius: 8px;',
    '  font-size: 15px; font-weight: 600; cursor: pointer;',
    '  transition: opacity 0.2s, transform 0.1s;',
    '  margin-bottom: 10px; display: flex; align-items: center; justify-content: center; gap: 10px;',
    '}',
    '.auth-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none !important; }',
    '.auth-btn:not(:disabled):active { transform: scale(0.97); }',
    '.btn-google { background: #fff; color: #333; }',
    '.btn-guest  { background: transparent; color: rgba(255,255,255,0.6); border: 1px solid rgba(255,255,255,0.2); }',
    '.btn-guest:not(:disabled):hover { background: rgba(255,255,255,0.08); color: #fff; }',
    /* ── Spinner ── */
    '.auth-spinner-wrap {',
    '  display: none; align-items: center; justify-content: center;',
    '  gap: 10px; color: rgba(255,255,255,0.8); font-size: 14px;',
    '  height: 36px; margin-top: 6px;',
    '}',
    '.auth-spinner-wrap.visible { display: flex; }',
    '.spinner-ring {',
    '  width: 22px; height: 22px;',
    '  border: 3px solid rgba(255,255,255,0.2);',
    '  border-top-color: #5db87a;',
    '  border-radius: 50%;',
    '  animation: axiom-spin 0.7s linear infinite;',
    '  flex-shrink: 0;',
    '}',
    '@keyframes axiom-spin { to { transform: rotate(360deg); } }',
    '.auth-error {',
    '  min-height: 20px; margin-top: 12px;',
    '  font-size: 13px; color: #ff6b6b;',
    '  line-height: 1.4;',
    '}'
  ].join('\n');

  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ── HTML ────────────────────────────────────────────────────
  var overlay = document.createElement('div');
  overlay.id = 'axiom-auth-overlay';
  overlay.innerHTML = [
    '<div class="auth-card">',
    '  <div class="auth-logo">Axioma Studios</div>',
    '  <div class="auth-title">Universe Axiom Games</div>',
    '  <div class="auth-subtitle">Caçador da Amazônia</div>',
    '  <button id="axiom-btn-google" class="auth-btn btn-google">',
    '    <svg width="18" height="18" viewBox="0 0 48 48">',
    '      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>',
    '      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>',
    '      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>',
    '      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>',
    '    </svg>',
    '    Entrar com Google',
    '  </button>',
    '  <button id="axiom-btn-guest" class="auth-btn btn-guest">',
    '    Jogar como convidado',
    '  </button>',
    '  <div id="axiom-spinner" class="auth-spinner-wrap">',
    '    <div class="spinner-ring"></div>',
    '    <span id="axiom-spinner-text">Entrando...</span>',
    '  </div>',
    '  <div id="axiom-auth-error" class="auth-error"></div>',
    '</div>'
  ].join('');
  document.body.appendChild(overlay);

  var btnGoogle = document.getElementById('axiom-btn-google');
  var btnGuest  = document.getElementById('axiom-btn-guest');
  var spinnerWrap = document.getElementById('axiom-spinner');
  var spinnerText = document.getElementById('axiom-spinner-text');
  var errorEl     = document.getElementById('axiom-auth-error');

  // ── Helpers ─────────────────────────────────────────────────
  function showSpinner(msg) {
    spinnerText.textContent = msg || 'Entrando...';
    spinnerWrap.classList.add('visible');
    errorEl.textContent = '';
    btnGoogle.disabled = true;
    btnGuest.disabled  = true;
  }

  function hideSpinner() {
    spinnerWrap.classList.remove('visible');
    btnGoogle.disabled = false;
    btnGuest.disabled  = false;
  }

  function showError(msg) {
    hideSpinner();
    errorEl.textContent = msg;
  }

  function onAuthReady(user) {
    window.__AXIOM_USER__  = user;
    window.__AXIOM_READY__ = true;
    overlay.remove();
    window.dispatchEvent(new CustomEvent('axiom-auth-ready', { detail: { user: user } }));
  }

  // ── Verifica sessao existente ───────────────────────────────
  auth.onAuthStateChanged(function (user) {
    if (user) {
      // Ja logado — jogo inicia direto sem mostrar overlay
      onAuthReady(user);
      return;
    }
    // Nenhuma sessao — exibe tela de login
    overlay.classList.add('visible');
  });

  // ── Login com Google ────────────────────────────────────────
  btnGoogle.addEventListener('click', function () {
    showSpinner('Entrando...');
    var provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider)
      .then(function (result) {
        onAuthReady(result.user);
      })
      .catch(function (err) {
        if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
          hideSpinner();
          return;
        }
        showError('Erro ao entrar: ' + (err.message || 'tente novamente'));
      });
  });

  // ── Jogar como convidado ────────────────────────────────────
  btnGuest.addEventListener('click', function () {
    showSpinner('Carregando...');
    auth.signInAnonymously()
      .then(function (result) {
        onAuthReady(result.user);
      })
      .catch(function () {
        // Autenticacao anonima desabilitada — entra direto
        onAuthReady(null);
      });
  });

})();
