/**
 * Jellyfin Background Trailer
 * Toca trailer do YouTube em background nas paginas de detalhes de Filmes e Series.
 * Mudo por padrao, com botao para ativar som.
 *
 * Compativel com: Jellyfin 10.11+ web, File Transformation ou JS Injector.
 * Autor: Dedalo (Iris ecosystem)
 * Licenca: MIT
 */

(function () {
  'use strict';

  // ============================================================
  // CONFIGURACAO
  // ============================================================
  var CONFIG = {
    // Tipos de midia que terao trailer no fundo
    mediaTypes: ['Movie', 'Series'],

    // Delay antes de iniciar o trailer (ms)
    startDelay: 2500,

    // Opacidade do video de fundo (0.0 a 1.0)
    backdropOpacity: 0.6,

    // Se deve fazer fade-in
    fadeIn: true,

    // Duracao do fade-in (ms)
    fadeDuration: 1200,

    // Posicao do botao de som
    soundButtonPosition: 'bottom-right',

    // Icones do botao de som
    soundButtonIcon: { muted: '\uD83D\uDD07', unmuted: '\uD83D\uDD0A' },

    // Respeitar prefers-reduced-motion
    respectReducedMotion: true
  };

  // ============================================================
  // ESTADO
  // ============================================================
  var state = {
    currentItemId: null,
    currentMediaType: null,
    videoContainer: null,
    player: null,
    soundButton: null,
    isMuted: true,
    ytApiReady: false,
    ytApiLoading: false,
    pausedByVisibility: false,
    lastHash: '',
    renderGeneration: 0
  };

  // ============================================================
  // UTILITARIOS
  // ============================================================

  function getApiClient() {
    return window.ApiClient || null;
  }

  function getBaseUrl() {
    var apiClient = getApiClient();
    try {
      if (apiClient && typeof apiClient.serverAddress === 'function') {
        var address = apiClient.serverAddress();
        if (address) return String(address).replace(/\/+$/, '');
      }
    } catch (e) { /* ignore */ }
    return window.location.origin;
  }

  function getApiUrl(path) {
    var apiClient = getApiClient();
    try {
      if (apiClient && typeof apiClient.getUrl === 'function') {
        return apiClient.getUrl(path.replace(/^\//, ''));
      }
    } catch (e) { /* ignore */ }
    return getBaseUrl() + path;
  }

  // Jellyfin Web 10.11 guarda as credenciais em
  // localStorage['jellyfin_credentials'] = { Servers: [{ UserId, AccessToken, ... }] }.
  // O caminho principal, porem, e o window.ApiClient exposto pelo proprio cliente web.
  function getStoredServer() {
    try {
      var stored = localStorage.getItem('jellyfin_credentials');
      if (!stored) return null;
      var parsed = JSON.parse(stored);
      var servers = (parsed && parsed.Servers) || [];
      var origin = window.location.origin;
      var fallback = null;
      for (var i = 0; i < servers.length; i++) {
        var server = servers[i];
        if (!server || !server.AccessToken || !server.UserId) continue;
        if (!fallback) fallback = server;
        var addresses = [server.ManualAddress, server.LocalAddress, server.RemoteAddress];
        for (var j = 0; j < addresses.length; j++) {
          if (addresses[j] && String(addresses[j]).replace(/\/+$/, '') === origin) {
            return server;
          }
        }
      }
      return fallback;
    } catch (e) {
      return null;
    }
  }

  function getAuthToken() {
    var apiClient = getApiClient();
    try {
      if (apiClient && typeof apiClient.accessToken === 'function') {
        var token = apiClient.accessToken();
        if (token) return token;
      }
      if (apiClient && apiClient._serverInfo && apiClient._serverInfo.AccessToken) {
        return apiClient._serverInfo.AccessToken;
      }
    } catch (e) { /* ignore */ }
    var server = getStoredServer();
    return server ? server.AccessToken : null;
  }

  function getUserId() {
    var apiClient = getApiClient();
    try {
      if (apiClient && typeof apiClient.getCurrentUserId === 'function') {
        var userId = apiClient.getCurrentUserId();
        if (userId) return userId;
      }
    } catch (e) { /* ignore */ }
    var server = getStoredServer();
    return server ? server.UserId : null;
  }

  function getHeaders() {
    var token = getAuthToken();
    var headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'MediaBrowser Token="' + token + '"';
    return headers;
  }

  function extractYouTubeId(url) {
    if (!url) return null;
    var patterns = [
      /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{11})/,
      /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/
    ];
    for (var i = 0; i < patterns.length; i++) {
      var match = url.match(patterns[i]);
      if (match) return match[1];
    }
    return null;
  }

  function shouldRespectReducedMotion() {
    if (!CONFIG.respectReducedMotion) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // ============================================================
  // YOUTUBE IFRAME API
  // ============================================================

  function youtubeApiAvailable() {
    return !!(window.YT && window.YT.Player);
  }

  function loadYouTubeAPI() {
    return new Promise(function (resolve, reject) {
      // Outro plugin (ex.: Media Bar Enhanced) pode ja ter carregado a API.
      // Nesse caso onYouTubeIframeAPIReady nao dispara de novo.
      if (state.ytApiReady || youtubeApiAvailable()) {
        state.ytApiReady = true;
        state.ytApiLoading = false;
        resolve();
        return;
      }

      var settled = false;
      function done() {
        if (settled) return;
        settled = true;
        state.ytApiReady = true;
        state.ytApiLoading = false;
        resolve();
      }
      function fail(error) {
        if (settled) return;
        settled = true;
        state.ytApiLoading = false;
        reject(error);
      }

      // Espera ativa: cobre API carregada por outro plugin e o callback global.
      var check = setInterval(function () {
        if (youtubeApiAvailable()) {
          clearInterval(check);
          clearTimeout(timeout);
          done();
        }
      }, 100);
      var timeout = setTimeout(function () {
        clearInterval(check);
        fail(new Error('Timeout ao carregar YouTube API'));
      }, 10000);

      if (state.ytApiLoading) return;
      state.ytApiLoading = true;

      var origReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (origReady) {
          try { origReady(); } catch (e) { /* ignore */ }
        }
        clearInterval(check);
        clearTimeout(timeout);
        done();
      };

      var existing = document.querySelector('script[src*="youtube.com/iframe_api"], script[src*="youtube-nocookie.com/iframe_api"]');
      if (existing) return;

      var tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = function () {
        clearInterval(check);
        clearTimeout(timeout);
        fail(new Error('Falha ao carregar YouTube API'));
      };
      document.head.appendChild(tag);
    });
  }

  // ============================================================
  // CRIACAO DO ELEMENTO DE VIDEO
  // ============================================================

  function createVideoContainer() {
    var container = document.createElement('div');
    container.id = 'jf-bg-trailer-container';
    container.setAttribute('aria-hidden', 'true');

    container.style.cssText = [
      'position: fixed',
      'top: 0',
      'left: 0',
      'width: 100vw',
      'height: 100vh',
      'z-index: 0',
      'pointer-events: none',
      'overflow: hidden',
      'background: #000'
    ].join('; ') + ';';

    var wrapper = document.createElement('div');
    wrapper.id = 'jf-bg-trailer-wrapper';
    wrapper.style.cssText = [
      'position: absolute',
      'top: 50%',
      'left: 50%',
      'transform: translate(-50%, -50%)',
      'width: 100vw',
      'height: 56.25vw',
      'min-height: 100vh',
      'min-width: 177.78vh',
      'pointer-events: none'
    ].join('; ') + ';';

    var playerDiv = document.createElement('div');
    playerDiv.id = 'jf-bg-trailer-player';
    playerDiv.style.cssText = 'width: 100%; height: 100%; pointer-events: none;';

    wrapper.appendChild(playerDiv);
    container.appendChild(wrapper);

    if (CONFIG.fadeIn && !shouldRespectReducedMotion()) {
      container.style.opacity = '0';
      container.style.transition = 'opacity ' + CONFIG.fadeDuration + 'ms ease-in';
    }

    return container;
  }

  function createSoundButton() {
    var btn = document.createElement('button');
    btn.id = 'jf-bg-trailer-sound';
    btn.setAttribute('aria-label', 'Ativar/desativar som do trailer');
    btn.title = 'Ativar/desativar som do trailer';

    var pos = CONFIG.soundButtonPosition;
    var posStyle = '';
    if (pos === 'bottom-right') posStyle = 'bottom: 20px; right: 20px;';
    else if (pos === 'bottom-left') posStyle = 'bottom: 20px; left: 20px;';
    else if (pos === 'top-right') posStyle = 'top: 80px; right: 20px;';
    else if (pos === 'top-left') posStyle = 'top: 80px; left: 20px;';

    btn.style.cssText = [
      'position: fixed',
      posStyle,
      'z-index: 10',
      'background: rgba(0, 0, 0, 0.6)',
      'border: 1px solid rgba(255, 255, 255, 0.2)',
      'border-radius: 50%',
      'width: 44px',
      'height: 44px',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'cursor: pointer',
      'font-size: 20px',
      'color: #fff',
      'transition: background 0.2s, transform 0.15s',
      'pointer-events: auto',
      'backdrop-filter: blur(4px)'
    ].filter(Boolean).join('; ') + ';';

    btn.textContent = CONFIG.soundButtonIcon.muted;

    btn.addEventListener('mouseenter', function () {
      btn.style.background = 'rgba(0, 0, 0, 0.8)';
      btn.style.transform = 'scale(1.1)';
    });
    btn.addEventListener('mouseleave', function () {
      btn.style.background = 'rgba(0, 0, 0, 0.6)';
      btn.style.transform = 'scale(1)';
    });

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleSound();
    });

    return btn;
  }

  // ============================================================
  // CONTROLE DE SOM
  // ============================================================

  function toggleSound() {
    if (!state.player) return;

    state.isMuted = !state.isMuted;

    try {
      if (state.isMuted) {
        state.player.mute();
      } else {
        state.player.unMute();
        state.player.setVolume(50);
      }

      if (state.soundButton) {
        state.soundButton.textContent = state.isMuted
          ? CONFIG.soundButtonIcon.muted
          : CONFIG.soundButtonIcon.unmuted;
      }
    } catch (e) {
      console.warn('[BG-Trailer] Erro ao mudar som:', e);
    }
  }

  // ============================================================
  // BUSCA DE TRAILER NA API
  // ============================================================

  function fetchItemTrailer(itemId) {
    var userId = getUserId();
    if (!userId) {
      console.warn('[BG-Trailer] UserId nao encontrado');
      return Promise.resolve(null);
    }

    var url = getApiUrl('/Users/' + userId + '/Items/' + itemId + '?Fields=RemoteTrailers,Type');

    return fetch(url, { headers: getHeaders() })
      .then(function (response) {
        if (!response.ok) {
          console.warn('[BG-Trailer] API retornou ' + response.status);
          return null;
        }
        return response.json();
      })
      .then(function (item) {
        if (!item) return null;

        if (CONFIG.mediaTypes.indexOf(item.Type) === -1) {
          return null;
        }

        state.currentMediaType = item.Type;

        var trailers = item.RemoteTrailers || [];
        for (var i = 0; i < trailers.length; i++) {
          var ytId = extractYouTubeId(trailers[i].Url);
          if (ytId) {
            return {
              youtubeId: ytId,
              name: trailers[i].Name,
              type: item.Type
            };
          }
        }

        return null;
      })
      .catch(function (e) {
        console.error('[BG-Trailer] Erro ao buscar trailer:', e);
        return null;
      });
  }

  // ============================================================
  // RENDERIZACAO DO TRAILER
  // ============================================================

  function renderTrailer(youtubeId) {
    var generation = ++state.renderGeneration;
    clearTrailer(true);

    loadYouTubeAPI().then(function () {
      if (generation !== state.renderGeneration) return;
      var container = createVideoContainer();
      document.body.appendChild(container);
      state.videoContainer = container;

      var playerDiv = container.querySelector('#jf-bg-trailer-player');

      if (window.YT && window.YT.Player) {
        state.player = new window.YT.Player(playerDiv, {
          host: 'https://www.youtube-nocookie.com',
          videoId: youtubeId,
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            showinfo: 0,
            cc_load_policy: 0,
            color: 'white',
            enablejsapi: 1,
            origin: window.location.origin
          },
          events: {
            onReady: function (event) {
              state.isMuted = true;
              event.target.mute();
              event.target.setVolume(0);

              if (CONFIG.fadeIn && !shouldRespectReducedMotion()) {
                requestAnimationFrame(function () {
                  container.style.opacity = String(CONFIG.backdropOpacity);
                });
              } else {
                container.style.opacity = String(CONFIG.backdropOpacity);
              }

              if (!state.soundButton) {
                state.soundButton = createSoundButton();
                document.body.appendChild(state.soundButton);
              }
            },
            onError: function (event) {
              console.warn('[BG-Trailer] Erro no player YouTube:', event.data);
              clearTrailer();
            },
            onStateChange: function (event) {
              if (event.data === 0) {
                event.target.playVideo();
              }
            }
          }
        });
      } else {
        // Fallback: iframe simples
        var iframe = document.createElement('iframe');
        iframe.style.cssText = 'width: 100%; height: 100%; border: none; pointer-events: none;';
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + youtubeId +
          '?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&showinfo=0&cc_load_policy=0&enablejsapi=1&origin=' +
          encodeURIComponent(window.location.origin);
        iframe.allow = 'autoplay; encrypted-media';
        playerDiv.appendChild(iframe);

        if (CONFIG.fadeIn && !shouldRespectReducedMotion()) {
          requestAnimationFrame(function () {
            container.style.opacity = String(CONFIG.backdropOpacity);
          });
        } else {
          container.style.opacity = String(CONFIG.backdropOpacity);
        }

        if (!state.soundButton) {
          state.soundButton = createSoundButton();
          document.body.appendChild(state.soundButton);
        }
      }
    }).catch(function (e) {
      console.error('[BG-Trailer] YouTube API nao carregou:', e);
    });
  }

  // ============================================================
  // LIMPEZA
  // ============================================================

  function clearTrailer(keepCurrentItem) {
    if (!keepCurrentItem) state.renderGeneration++;
    if (state.player && state.player.destroy) {
      try { state.player.destroy(); } catch (e) { /* ignore */ }
    }

    if (state.videoContainer && state.videoContainer.parentNode) {
      state.videoContainer.parentNode.removeChild(state.videoContainer);
    }

    if (state.soundButton && state.soundButton.parentNode) {
      state.soundButton.parentNode.removeChild(state.soundButton);
    }

    state.videoContainer = null;
    state.player = null;
    state.soundButton = null;
    state.isMuted = true;
    state.pausedByVisibility = false;
    if (!keepCurrentItem) {
      state.currentItemId = null;
      state.currentMediaType = null;
    }
  }

  // ============================================================
  // DETECCAO DE PAGINA
  // ============================================================

  function getItemIdFromHash() {
    var hash = window.location.hash;
    var detailsMatch = hash.match(/details\?id=([a-f0-9]+)/i);
    if (detailsMatch) return detailsMatch[1];

    var movieMatch = hash.match(/#\/movie\/([a-f0-9]+)/i);
    if (movieMatch) return movieMatch[1];

    var seriesMatch = hash.match(/#\/series\/([a-f0-9]+)/i);
    if (seriesMatch) return seriesMatch[1];

    return null;
  }

  function isDetailPage() {
    var hash = window.location.hash;
    return hash.indexOf('/details') !== -1 ||
           hash.indexOf('/movie/') !== -1 ||
           hash.indexOf('/series/') !== -1;
  }

  // ============================================================
  // LOOP PRINCIPAL
  // ============================================================

  function checkAndRender() {
    if (shouldRespectReducedMotion()) {
      if (state.videoContainer) clearTrailer();
      return;
    }

    if (!isDetailPage()) {
      if (state.videoContainer) {
        clearTrailer();
      }
      return;
    }

    var itemId = getItemIdFromHash();
    if (!itemId) return;

    if (itemId === state.currentItemId && state.videoContainer) return;

    state.currentItemId = itemId;

    setTimeout(function () {
      if (getItemIdFromHash() !== itemId) return;

      fetchItemTrailer(itemId).then(function (trailer) {
        if (getItemIdFromHash() !== itemId) return;

        if (trailer) {
          console.log('[BG-Trailer] Iniciando trailer: ' + trailer.name + ' (' + trailer.type + ')');
          renderTrailer(trailer.youtubeId);
        } else {
          console.log('[BG-Trailer] Nenhum trailer do YouTube encontrado para este item');
        }
      });
    }, CONFIG.startDelay);
  }

  // ============================================================
  // OBSERVER DE NAVEGACAO
  // ============================================================

  function setupNavigationObserver() {
    function onNavigate() {
      var newHash = window.location.hash;
      if (newHash !== state.lastHash) {
        state.lastHash = newHash;
        setTimeout(checkAndRender, 300);
      }
    }

    window.addEventListener('hashchange', onNavigate);
    window.addEventListener('popstate', onNavigate);

    // O roteador do Jellyfin troca a rota com history.pushState/replaceState,
    // o que nem sempre dispara hashchange. Sem isto, o trailer so aparecia
    // apos recarregar a pagina ja na tela de detalhes.
    if (!window.__jfBgTrailerHistoryPatched) {
      window.__jfBgTrailerHistoryPatched = true;
      ['pushState', 'replaceState'].forEach(function (method) {
        var original = window.history[method];
        if (typeof original !== 'function') return;
        window.history[method] = function () {
          var result = original.apply(this, arguments);
          onNavigate();
          return result;
        };
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (!state.player) return;
      try {
        if (document.hidden) {
          state.pausedByVisibility = true;
          state.player.pauseVideo();
        } else if (state.pausedByVisibility) {
          state.pausedByVisibility = false;
          state.player.playVideo();
        }
      } catch (e) { /* ignore */ }
    });

    var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var onMotionChange = function () { checkAndRender(); };
    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', onMotionChange);
    } else if (typeof motionQuery.addListener === 'function') {
      motionQuery.addListener(onMotionChange);
    }

    state.lastHash = window.location.hash;
    setTimeout(checkAndRender, 1000);
  }

  // ============================================================
  // INICIALIZACAO
  // ============================================================

  function init() {
    console.log('[BG-Trailer] Inicializando Background Trailer...');

    var style = document.createElement('style');
    style.textContent = [
      '.itemDetailPage,',
      '.detailPagePrimaryContent,',
      '.detailPageSecondaryContent,',
      '.detailSectionContent,',
      '.layout,',
      '.mainDetailButtons,',
      '.itemMiscInfo,',
      '.itemTags {',
      '  position: relative;',
      '  z-index: 1;',
      '}',
      '',
      '#jf-bg-trailer-sound:focus-visible {',
      '  outline: 2px solid var(--calm-focus, #93e6d6);',
      '  outline-offset: 2px;',
      '}',
      '',
      '@media (prefers-reduced-motion: reduce) {',
      '  #jf-bg-trailer-container {',
      '    transition: none !important;',
      '  }',
      '}'
    ].join('\n');
    document.head.appendChild(style);

    setupNavigationObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();