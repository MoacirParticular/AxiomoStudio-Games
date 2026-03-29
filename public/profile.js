/**
 * Axioma Games — Perfil do Usuário
 * Modal de edição de perfil: nome validado + avatar redimensionado/comprimido.
 * Deve ser carregado APÓS auth.js e Firebase SDKs (auth + storage).
 */
(function () {
  'use strict';

  // ── Validação de nome ───────────────────────────────────────
  // Permite letras (incluindo acentuadas), números, espaços e hífens
  var NAME_REGEX = /^[a-zA-ZÀ-ÿ0-9 \-]{3,20}$/;
  var BLOCKED_WORDS = [
    'puta', 'merda', 'foda', 'caralho', 'buceta', 'viado', 'porra',
    'cuzao', 'cuzão', 'vadia', 'vagabunda', 'piranha', 'safada',
    'fuck', 'shit', 'bitch', 'asshole', 'nigger', 'faggot'
  ];

  function validateName(name) {
    var trimmed = (name || '').trim();
    if (trimmed.length < 3) return 'Nome muito curto (mínimo 3 caracteres)';
    if (trimmed.length > 20) return 'Nome muito longo (máximo 20 caracteres)';
    if (!NAME_REGEX.test(trimmed)) return 'Use apenas letras, números, espaços e hífens';
    var lower = trimmed.toLowerCase();
    for (var i = 0; i < BLOCKED_WORDS.length; i++) {
      if (lower.indexOf(BLOCKED_WORDS[i]) !== -1) {
        return 'Nome contém palavras não permitidas';
      }
    }
    return null; // válido
  }

  // ── Compressão de imagem ────────────────────────────────────
  // Redimensiona para 200×200 (crop centralizado), converte para WebP/JPEG
  // qualidade 0.7, iterando até ≤ 100 KB.
  function compressImage(file, callback) {
    var MAX_PX   = 200;
    var MAX_BYTES = 100 * 1024; // 100 KB
    var reader = new FileReader();

    reader.onerror = function () { callback('Erro ao ler arquivo'); };
    reader.onload  = function (e) {
      var img = new Image();
      img.onerror = function () { callback('Formato de imagem não suportado'); };
      img.onload  = function () {
        // ── Crop quadrado centralizado ──
        var srcW = img.naturalWidth;
        var srcH = img.naturalHeight;
        var side = Math.min(srcW, srcH);
        var sx   = (srcW - side) / 2;
        var sy   = (srcH - side) / 2;

        var canvas = document.createElement('canvas');
        canvas.width  = MAX_PX;
        canvas.height = MAX_PX;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, side, side, 0, 0, MAX_PX, MAX_PX);

        // ── Detecta suporte a WebP ──
        var testWebP = canvas.toDataURL('image/webp');
        var useWebP  = testWebP.indexOf('data:image/webp') === 0;
        var mimeType = useWebP ? 'image/webp' : 'image/jpeg';

        // ── Itera qualidade até ≤ 100 KB ──
        var quality = 0.7;
        var dataUrl;
        do {
          dataUrl = canvas.toDataURL(mimeType, quality);
          // Estimativa de bytes: base64 tem overhead ~4/3
          var b64 = dataUrl.substring(dataUrl.indexOf(',') + 1);
          var bytes = Math.floor(b64.length * 3 / 4);
          if (bytes <= MAX_BYTES || quality <= 0.3) break;
          quality = Math.max(0.3, quality - 0.1);
        } while (true);

        callback(null, dataUrl, mimeType);
      };
      img.src = e.target.result;
    };

    reader.readAsDataURL(file);
  }

  // ── Upload para Firebase Storage ───────────────────────────
  function uploadAvatar(dataUrl, mimeType, uid, callback) {
    try {
      var storage = firebase.storage();
      var ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
      var ref = storage.ref('avatars/' + uid + '/profile.' + ext);
      ref.putString(dataUrl, 'data_url', { contentType: mimeType })
        .then(function (snap) { return snap.ref.getDownloadURL(); })
        .then(function (url) { callback(null, url); })
        .catch(function (err) { callback(err.message || 'Erro no upload'); });
    } catch (e) {
      callback('Firebase Storage não disponível: ' + (e.message || e));
    }
  }

  // ── CSS ─────────────────────────────────────────────────────
  var css = [
    /* Botão flutuante de perfil */
    '#axiom-profile-btn {',
    '  position: fixed; top: 36px; right: 8px; z-index: 9999;',
    '  width: 28px; height: 28px;',
    '  background: rgba(0,0,0,0.75); border: 1px solid #555;',
    '  border-radius: 50%; cursor: pointer;',
    '  display: flex; align-items: center; justify-content: center;',
    '  overflow: hidden; padding: 0;',
    '  transition: border-color 0.2s;',
    '}',
    '#axiom-profile-btn:hover { border-color: #5db87a; }',
    '#axiom-profile-btn img { width: 100%; height: 100%; object-fit: cover; }',
    '#axiom-profile-btn svg { opacity: 0.8; }',

    /* Overlay de fundo */
    '#axiom-profile-overlay {',
    '  position: fixed; inset: 0; z-index: 10001;',
    '  background: rgba(0,0,0,0.75);',
    '  display: none; align-items: center; justify-content: center;',
    '  font-family: Arial, sans-serif;',
    '}',
    '#axiom-profile-overlay.visible { display: flex; }',

    /* Card */
    '.axiom-profile-card {',
    '  background: linear-gradient(160deg, #0a1a0f 0%, #0d2b15 100%);',
    '  border: 1px solid rgba(255,255,255,0.12);',
    '  border-radius: 16px; padding: 32px 28px;',
    '  width: 100%; max-width: 320px; text-align: center;',
    '  color: #fff;',
    '}',
    '.ap-title { font-size: 18px; font-weight: bold; margin-bottom: 20px; color: #5db87a; }',

    /* Avatar */
    '.ap-avatar-wrap {',
    '  position: relative; width: 90px; height: 90px;',
    '  margin: 0 auto 16px; cursor: pointer;',
    '}',
    '.ap-avatar {',
    '  width: 90px; height: 90px; border-radius: 50%;',
    '  object-fit: cover; border: 2px solid #5db87a; display: block;',
    '}',
    '.ap-avatar-hover {',
    '  position: absolute; inset: 0; border-radius: 50%;',
    '  background: rgba(0,0,0,0.45);',
    '  display: flex; align-items: center; justify-content: center;',
    '  opacity: 0; transition: opacity 0.2s;',
    '  font-size: 11px; color: #fff; pointer-events: none;',
    '}',
    '.ap-avatar-wrap:hover .ap-avatar-hover { opacity: 1; }',

    /* Input */
    '.ap-input {',
    '  width: 100%; padding: 10px 12px;',
    '  background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2);',
    '  border-radius: 8px; color: #fff; font-size: 14px;',
    '  outline: none; margin-bottom: 4px; box-sizing: border-box;',
    '}',
    '.ap-input:focus { border-color: #5db87a; }',
    '.ap-hint { font-size: 11px; color: rgba(255,255,255,0.4); margin-bottom: 14px; text-align: left; }',

    /* Feedback */
    '.ap-error   { font-size: 12px; color: #ff6b6b; min-height: 18px; margin-bottom: 8px; text-align: left; }',
    '.ap-success { font-size: 12px; color: #5db87a;  min-height: 18px; margin-bottom: 8px; text-align: left; }',

    /* Botões */
    '.ap-btns { display: flex; gap: 8px; }',
    '.ap-btn {',
    '  flex: 1; padding: 11px;',
    '  border: none; border-radius: 8px;',
    '  font-size: 14px; font-weight: 600; cursor: pointer;',
    '  transition: opacity 0.2s, transform 0.1s;',
    '}',
    '.ap-btn:disabled { opacity: 0.5; cursor: not-allowed; }',
    '.ap-btn:not(:disabled):active { transform: scale(0.97); }',
    '.ap-btn-save   { background: #5db87a; color: #fff; }',
    '.ap-btn-cancel { background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.7); }',
    '.ap-btn-cancel:not(:disabled):hover { background: rgba(255,255,255,0.18); }'
  ].join('\n');

  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ── Ícone padrão (SVG inline) ───────────────────────────────
  var DEFAULT_AVATAR_SVG = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" viewBox="0 0 24 24" fill="#666">' +
    '<circle cx="12" cy="8" r="4"/>' +
    '<path d="M4 20c0-4 3.6-7 8-7s8 3 8 7H4z"/>' +
    '</svg>'
  );

  var USER_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#aaa">' +
    '<circle cx="12" cy="8" r="4"/>' +
    '<path d="M4 20c0-4 3.6-7 8-7s8 3 8 7H4z"/>' +
    '</svg>';

  // ── DOM ─────────────────────────────────────────────────────
  var profileBtn = document.createElement('button');
  profileBtn.id    = 'axiom-profile-btn';
  profileBtn.title = 'Meu Perfil';
  profileBtn.innerHTML = USER_ICON_SVG;
  document.body.appendChild(profileBtn);

  var overlay = document.createElement('div');
  overlay.id = 'axiom-profile-overlay';
  overlay.innerHTML = [
    '<div class="axiom-profile-card">',
    '  <div class="ap-title">Meu Perfil</div>',
    '  <div class="ap-avatar-wrap" id="ap-avatar-wrap">',
    '    <img class="ap-avatar" id="ap-avatar-img" alt="Avatar" />',
    '    <div class="ap-avatar-hover">Alterar foto</div>',
    '  </div>',
    '  <input type="file" id="ap-file-input" accept="image/*" style="display:none" />',
    '  <input type="text" id="ap-name-input" class="ap-input" placeholder="Seu nome" maxlength="20" autocomplete="off" />',
    '  <div class="ap-hint">3–20 caracteres · letras, números, espaços e hífens</div>',
    '  <div class="ap-error"   id="ap-error"></div>',
    '  <div class="ap-success" id="ap-success"></div>',
    '  <div class="ap-btns">',
    '    <button class="ap-btn ap-btn-cancel" id="ap-btn-cancel">Cancelar</button>',
    '    <button class="ap-btn ap-btn-save"   id="ap-btn-save">Salvar</button>',
    '  </div>',
    '</div>'
  ].join('');
  document.body.appendChild(overlay);

  var avatarImg  = document.getElementById('ap-avatar-img');
  var avatarWrap = document.getElementById('ap-avatar-wrap');
  var fileInput  = document.getElementById('ap-file-input');
  var nameInput  = document.getElementById('ap-name-input');
  var errorEl    = document.getElementById('ap-error');
  var successEl  = document.getElementById('ap-success');
  var btnSave    = document.getElementById('ap-btn-save');
  var btnCancel  = document.getElementById('ap-btn-cancel');

  var pendingDataUrl  = null;
  var pendingMimeType = null;

  // ── Helpers ─────────────────────────────────────────────────
  function getUser() { return window.__AXIOM_USER__ || null; }

  function isGuest() {
    var u = getUser();
    return !u || u.isAnonymous;
  }

  function setAvatarSrc(src) {
    avatarImg.src = src || DEFAULT_AVATAR_SVG;
  }

  function syncProfileBtn() {
    var u = getUser();
    if (u && !u.isAnonymous && u.photoURL) {
      profileBtn.innerHTML = '<img src="' + u.photoURL + '" alt="Avatar" />';
    } else {
      profileBtn.innerHTML = USER_ICON_SVG;
    }
  }

  function setLoading(loading) {
    btnSave.disabled   = loading;
    btnCancel.disabled = loading;
    btnSave.textContent = loading ? 'Salvando...' : 'Salvar';
  }

  // ── Abrir / fechar ───────────────────────────────────────────
  function openProfile() {
    if (isGuest()) return;
    var u = getUser();
    pendingDataUrl  = null;
    pendingMimeType = null;
    errorEl.textContent   = '';
    successEl.textContent = '';
    nameInput.value = u.displayName || '';
    setAvatarSrc(u.photoURL || '');
    setLoading(false);
    overlay.classList.add('visible');
    nameInput.focus();
  }

  function closeProfile() {
    overlay.classList.remove('visible');
    pendingDataUrl  = null;
    pendingMimeType = null;
  }

  // ── Botão flutuante (só aparece para usuários autenticados) ──
  function updateBtnVisibility() {
    profileBtn.style.display = isGuest() ? 'none' : 'flex';
    syncProfileBtn();
  }

  // ── Selecionar e processar imagem ────────────────────────────
  avatarWrap.addEventListener('click', function () {
    if (!isGuest()) fileInput.click();
  });

  fileInput.addEventListener('change', function () {
    var file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      errorEl.textContent = 'Selecione um arquivo de imagem (JPG, PNG, WebP…)';
      return;
    }

    errorEl.textContent   = '';
    successEl.textContent = 'Processando imagem…';

    // Preview imediato enquanto comprime
    var objectUrl = URL.createObjectURL(file);
    avatarImg.src = objectUrl;

    compressImage(file, function (err, dataUrl, mimeType) {
      URL.revokeObjectURL(objectUrl);
      if (err) {
        errorEl.textContent   = err;
        successEl.textContent = '';
        setAvatarSrc((getUser() || {}).photoURL || '');
        return;
      }

      pendingDataUrl  = dataUrl;
      pendingMimeType = mimeType;
      avatarImg.src   = dataUrl;

      // Informa tamanho final
      var b64   = dataUrl.substring(dataUrl.indexOf(',') + 1);
      var bytes = Math.floor(b64.length * 3 / 4);
      var kb    = Math.round(bytes / 1024);
      successEl.textContent = 'Imagem pronta (' + kb + ' KB)';
    });
  });

  // ── Validação em tempo real ──────────────────────────────────
  nameInput.addEventListener('input', function () {
    var err = validateName(nameInput.value);
    errorEl.textContent = err || '';
    if (!err) successEl.textContent = '';
  });

  // ── Salvar ───────────────────────────────────────────────────
  btnSave.addEventListener('click', function () {
    var u = getUser();
    if (!u) return;

    var nameErr = validateName(nameInput.value);
    if (nameErr) {
      errorEl.textContent = nameErr;
      return;
    }

    setLoading(true);
    errorEl.textContent   = '';
    successEl.textContent = 'Salvando…';

    var newName = nameInput.value.trim();

    function finalize(photoURL) {
      var updates = { displayName: newName };
      if (photoURL) updates.photoURL = photoURL;

      u.updateProfile(updates)
        .then(function () {
          if (photoURL) {
            profileBtn.innerHTML = '<img src="' + photoURL + '" alt="Avatar" />';
          }
          setLoading(false);
          successEl.textContent = 'Perfil atualizado!';
          errorEl.textContent   = '';
          setTimeout(closeProfile, 1200);
        })
        .catch(function (err) {
          setLoading(false);
          successEl.textContent = '';
          errorEl.textContent = 'Erro ao salvar: ' + (err.message || 'tente novamente');
        });
    }

    if (pendingDataUrl) {
      uploadAvatar(pendingDataUrl, pendingMimeType, u.uid, function (err, url) {
        if (err) {
          setLoading(false);
          successEl.textContent = '';
          errorEl.textContent = 'Erro no upload da imagem: ' + err;
          return;
        }
        finalize(url);
      });
    } else {
      finalize(null);
    }
  });

  // ── Cancelar / fechar clicando fora ─────────────────────────
  btnCancel.addEventListener('click', closeProfile);
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeProfile();
  });

  // ── Abrir modal ──────────────────────────────────────────────
  profileBtn.addEventListener('click', openProfile);

  // ── Expõe API global ─────────────────────────────────────────
  window.AxiomaProfile = {
    show: openProfile,
    hide: closeProfile,
    validate: validateName
  };

  // ── Inicializa após autenticação ─────────────────────────────
  function init() {
    updateBtnVisibility();
  }

  if (window.__AXIOM_READY__) {
    init();
  } else {
    window.addEventListener('axiom-auth-ready', init, { once: true });
  }

})();
