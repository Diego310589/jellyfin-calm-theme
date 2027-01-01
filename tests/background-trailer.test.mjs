import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../jellyfin-background-trailer.js', import.meta.url), 'utf8');

function makeElement() {
  return {
    style: {},
    children: [],
    parentNode: null,
    setAttribute() {},
    addEventListener() {},
    appendChild(child) { child.parentNode = this; this.children.push(child); return child; },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); },
    querySelector() { return makeElement(); },
  };
}

function runScript({ reducedMotion = false, initialHash = '#/details?id=abc123' } = {}) {
  const listeners = { window: {}, document: {} };
  const timers = [];
  const fetches = [];
  const players = [];

  const document = {
    readyState: 'complete',
    hidden: false,
    head: makeElement(),
    body: makeElement(),
    createElement: () => makeElement(),
    querySelector: () => null,
    addEventListener: (name, fn) => { listeners.document[name] = fn; },
  };

  const window = {
    location: { hash: initialHash, origin: 'http://jellyfin.local:8096' },
    matchMedia: () => ({
      matches: reducedMotion,
      addEventListener() {},
      addListener() {},
    }),
    addEventListener: (name, fn) => { listeners.window[name] = fn; },
    history: {
      pushState(_state, _title, url) { if (url) window.location.hash = String(url).slice(String(url).indexOf('#')); },
      replaceState(_state, _title, url) { if (url) window.location.hash = String(url).slice(String(url).indexOf('#')); },
    },
    ApiClient: {
      getCurrentUserId: () => 'user1',
      accessToken: () => 'token1',
      serverAddress: () => 'http://jellyfin.local:8096',
      getUrl: (path) => 'http://jellyfin.local:8096/' + path,
    },
    YT: {
      Player: class {
        constructor(el, opts) { this.opts = opts; players.push(this); opts.events.onReady({ target: this }); }
        mute() {}
        unMute() {}
        setVolume() {}
        pauseVideo() { this.paused = true; }
        playVideo() { this.paused = false; }
        destroy() {}
      },
    },
  };

  const context = vm.createContext({
    window,
    document,
    localStorage: { getItem: () => null },
    console,
    Promise,
    fetch: (url, opts) => {
      fetches.push({ url, opts });
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          Type: 'Movie',
          RemoteTrailers: [{ Url: 'https://www.youtube.com/watch?v=abcdefghijk', Name: 'Trailer' }],
        }),
      });
    },
    setTimeout: (fn) => { timers.push(fn); return timers.length; },
    clearTimeout() {},
    setInterval: () => 1,
    clearInterval() {},
    requestAnimationFrame: (fn) => fn(),
  });
  context.window = window;
  window.document = document;

  vm.runInContext(source, context);

  async function flushTimers() {
    while (timers.length) {
      const fn = timers.shift();
      fn();
      for (let i = 0; i < 10; i++) await Promise.resolve();
    }
    for (let i = 0; i < 10; i++) await Promise.resolve();
  }

  return { listeners, fetches, players, document, window, flushTimers };
}

test('autentica via ApiClient e cria player nocookie', async () => {
  const env = runScript();
  await env.flushTimers();
  assert.equal(env.fetches.length, 1);
  assert.match(env.fetches[0].url, /\/Users\/user1\/Items\/abc123/);
  assert.equal(env.fetches[0].opts.headers.Authorization, 'MediaBrowser Token="token1"');
  assert.equal(env.players.length, 1);
  assert.equal(env.players[0].opts.host, 'https://www.youtube-nocookie.com');
});

test('prefers-reduced-motion impede busca e player', async () => {
  const env = runScript({ reducedMotion: true });
  await env.flushTimers();
  assert.equal(env.fetches.length, 0);
  assert.equal(env.players.length, 0);
});

test('pausa com aba oculta e retoma ao voltar', async () => {
  const env = runScript();
  await env.flushTimers();
  assert.equal(env.players.length, 1);
  env.document.hidden = true;
  env.listeners.document.visibilitychange();
  assert.equal(env.players[0].paused, true);
  env.document.hidden = false;
  env.listeners.document.visibilitychange();
  assert.equal(env.players[0].paused, false);
});

test('sem MutationObserver no body', () => {
  assert.doesNotMatch(source, /MutationObserver/);
});

test('navegacao interna via pushState inicia o trailer sem recarregar', async () => {
  const env = runScript({ initialHash: '#/home' });
  await env.flushTimers();
  assert.equal(env.players.length, 0);
  env.window.history.pushState(null, '', '#/details?id=abc123');
  await env.flushTimers();
  assert.equal(env.fetches.length, 1);
  assert.equal(env.players.length, 1);
});
