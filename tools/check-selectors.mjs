#!/usr/bin/env node
/**
 * Verifica se todo seletor de classe usado no tema existe na fonte do
 * jellyfin-web informado. Serve para pegar, antes de publicar, regra que
 * não tem alvo (o erro silencioso deste tipo de tema).
 *
 * Uso:
 *   node tools/check-selectors.mjs --dir /caminho/jellyfin-web-10.11.11 [--css jellyfin-calm-theme.css]
 *
 * Sai com código 1 se algum seletor não for encontrado.
 * Sem --dir, sai com aviso claro (não inventa resultado).
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const get = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : fallback;
};

const dirArg = get('--dir', '');
const dir = dirArg ? resolve(dirArg) : '';
const cssPath = resolve(get('--css', 'jellyfin-calm-theme.css'));

if (!dir || !existsSync(dir)) {
  console.error('SKIP: informe --dir <caminho do jellyfin-web>.');
  console.error('Ex.: node tools/check-selectors.mjs --dir ./jellyfin-web-10.11.11');
  process.exit(2);
}

if (!existsSync(cssPath)) {
  console.error(`ERRO: CSS não encontrado em ${cssPath}`);
  process.exit(2);
}

function walk(root, exts = /\.(scss|css|tsx|jsx|ts|js|html)$/i, acc = []) {
  for (const entry of readdirSync(root)) {
    if (entry === 'node_modules' || entry === '.git') continue;
    const p = join(root, entry);
    if (statSync(p).isDirectory()) walk(p, exts, acc);
    else if (exts.test(p)) acc.push(p);
  }
  return acc;
}

/** Remove blocos de declaração (internos para externos) e devolve só os seletores. */
function selectorsOnly(css) {
  let s = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let prev;
  do {
    prev = s;
    s = s.replace(/\{[^{}]*\}/g, '');
  } while (s !== prev);
  return s;
}

const css = readFileSync(cssPath, 'utf8');
const remaining = selectorsOnly(css);
const classes = new Set(
  (remaining.match(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g) || []).map((c) => c.slice(1))
);

const srcDir = join(dir, 'src');
if (!existsSync(srcDir)) {
  console.error(`ERRO: ${srcDir} não existe. Aponte para a raiz do jellyfin-web.`);
  process.exit(2);
}

const files = walk(srcDir);
const corpus = new Map();
for (const f of files) corpus.set(f, readFileSync(f, 'utf8'));

const rows = [];
let missing = 0;
for (const cls of [...classes].sort()) {
  const esc = cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Aceita definicao em SCSS (.cardBox) e uso em TSX (className="cardBox").
  const re = new RegExp(`(?:\\.|["'\\s])${esc}(?![a-zA-Z0-9_-])`, 'g');
  let count = 0;
  for (const text of corpus.values()) {
    const m = text.match(re);
    if (m) count += m.length;
  }
  const ok = count > 0;
  if (!ok) missing += 1;
  rows.push({ cls, count, ok });
}

console.log(`CSS: ${cssPath}`);
console.log(`Fonte: ${dir} (${files.length} arquivos)`);
console.log(`Seletores de classe no tema: ${rows.length}`);
console.log('');
for (const r of rows) {
  console.log(`${r.ok ? 'OK  ' : 'FALHA'} .${r.cls} — ${r.count} ocorrência(s)`);
}
console.log('');
if (missing) {
  console.log(`FALHOU: ${missing} seletor(es) sem alvo na fonte.`);
  process.exit(1);
}
console.log('OK: todos os seletores de classe têm alvo na fonte.');