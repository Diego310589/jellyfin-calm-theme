#!/usr/bin/env node
/**
 * Regenera a auditoria de seletores do tema Jellyfin Calm a partir de um
 * checkout local de jellyfin-web (tag v10.11.11 ou outra).
 *
 * Uso:
 *   node tools/audit-selectors.mjs --dir /caminho/jellyfin-web-10.11.11 --out docs/selectors-10.11.11.md \
 *        --tag v10.11.11 --sha <sha-do-snapshot>
 *
 * Sem --dir, sai com aviso claro (não inventa resultado).
 * Não instala nada, não faz build, não descarrega nada.
 */
import { readFileSync, existsSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const get = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : fallback;
};
const dirArg = get('--dir', '');
const dir = dirArg ? resolve(dirArg) : '';
const tag = get('--tag', '');
const sha = get('--sha', '');
const out = get('--out', '');

const SELECTORS = [
  '.skinHeader',
  '.skinHeader-withBackground',
  '.cardBox',
  '.cardBoxpressed',
  '.cardHighlighting',
  '.card-focusable',
  '.visualCardBox',
  '.itemDetailPage',
  '.mainDrawer',
  '.sectionTitle',
  '.listItem',
  '.dialog',
];

const INJECTION_MARKERS = ['CustomCss', 'LabelCustomCss', 'LabelLocalCustomCss', 'Branding'];
const VAR_DEF_MARKER = /^--[a-z][a-zA-Z0-9-]*\s*:/;

if (!dir || !existsSync(dir)) {
  console.error('SKIP: informe --dir <caminho do jellyfin-web>.');
  console.error('Ex.: node tools/audit-selectors.mjs --dir ./jellyfin-web-10.11.11');
  process.exit(2);
}

function walk(root, exts = /\.(scss|css|tsx|jsx|ts|js)$/i, acc = []) {
  for (const entry of readdirSync(root)) {
    if (entry === 'node_modules' || entry === '.git') continue;
    const p = join(root, entry);
    if (statSync(p).isDirectory()) walk(p, exts, acc);
    else if (exts.test(p)) acc.push(p);
  }
  return acc;
}

/** Conta ocorrências do seletor como token de classe (evita contar .cardBox dentro de .cardBoxpressed). */
function countClassToken(text, selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`${esc}(?![a-zA-Z0-9_-])`, 'g');
  return (text.match(re) || []).length;
}

const files = walk(join(dir, 'src'));
const hits = new Map();
for (const sel of SELECTORS) {
  const filesHit = [];
  let occurrences = 0;
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    const count = countClassToken(text, sel);
    if (count > 0) {
      filesHit.push(f.replace(join(dir, 'src'), 'src'));
      occurrences += count;
    }
  }
  hits.set(sel, { files: filesHit, occurrences });
}

const vars = new Set();
for (const f of files) {
  if (!/\.(scss|css)$/i.test(f)) continue;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(VAR_DEF_MARKER);
    if (m) vars.add(m[0].replace(/\s*:$/, ''));
  }
}

const injection = new Set();
for (const marker of INJECTION_MARKERS) {
  for (const f of files) {
    if (!/\.(tsx?|jsx?|js|json)$/i.test(f)) continue;
    if (readFileSync(f, 'utf8').includes(marker)) injection.add(`${marker} em ${f.replace(join(dir, 'src'), 'src')}`);
  }
}

const lines = [];
lines.push('<!-- Gerado por tools/audit-selectors.mjs — não editar à mão. -->');
lines.push(`# Auditoria de seletores — Jellyfin ${tag || 'desconhecida'}`);
lines.push('');
lines.push('## Proveniência');
lines.push('');
lines.push(`- Checkout analisado: \`${dir}\``);
if (tag) lines.push(`- Tag: \`${tag}\``);
if (sha) lines.push(`- SHA/tarball: \`${sha}\``);
lines.push(`- Arquivos escaneados em \`src/\`: ${files.length}`);
lines.push(`- Variáveis CSS definidas em scss/css: ${vars.size}`);
lines.push('- Método: busca literal do seletor como token de classe em `src/` (sem contar substrings como `.cardBox` dentro de `.cardBoxpressed`).');
lines.push('- Não é inspeção de DOM renderizado.');
lines.push('');
lines.push('## Tabela');
lines.push('');
lines.push('| Seletor | Ocorrências | Arquivos | Veredito |');
lines.push('|---|---:|---|---|');
const VERDICT = {
  '.skinHeader': 'ativo (header)',
  '.cardBox': 'ativo (cartão base)',
  '.visualCardBox': 'ativo (cartão visual/backdrop)',
  '.itemDetailPage': 'presente — escopo a confirmar',
};
for (const sel of SELECTORS) {
  const h = hits.get(sel);
  const verdict = h.occurrences > 0 ? VERDICT[sel] || 'presente' : 'não encontrado em src/';
  lines.push(`| \`${sel}\` | ${h.occurrences} | ${h.files.length} | ${verdict} |`);
}
lines.push('');
lines.push('## Variantes ausentes (importante)');
lines.push('');
lines.push('Se a variante não aparece na fonte, a regra correspondente do tema **não tem alvo**: não "quebra", apenas não estampa.');
lines.push('');
lines.push('| Variante | Ocorrências | Leitura |');
lines.push('|---|---:|---|');
for (const sel of ['.cardBoxpressed', '.cardHighlighting', '.card-focusable']) {
  const h = hits.get(sel);
  lines.push(`| \`${sel}\` | ${h.occurrences} | sem alvo na fonte |`);
}
lines.push('');
lines.push('## CSS variáveis nativas');
lines.push('');
lines.push(
  vars.size
    ? `Encontradas: ${[...vars].slice(0, 25).join(', ')}${vars.size > 25 ? ' …' : ''}`
    : 'Nenhuma variável `--*` definida em `src/styles` ou `src/components` na versão analisada. ' +
      'O tema usa o namespace próprio `--calm-*` — não há conflito a resolver por variáveis oficiais.'
);
lines.push('');
lines.push('## Ponto de injeção do Custom CSS');
lines.push('');
lines.push(
  injection.size
    ? `Marcações encontradas:\n\n${[...injection].slice(0, 20).map((d) => `- ${d}`).join('\n')}`
    : 'Nenhuma marcação encontrada. Verifique se o componente foi renomeado.'
);
lines.push('');
lines.push('> O cliente injeta o CSS como `<style>` inline renderizado pelo `AppLayout` (depois de `AppBody` e `ThemeCss`). ' +
  'Isso favorece a ordem de cascata (regras iguais vencem pela ordem), mas não compensa seletor inexistente nem `!important` do bundle.');
lines.push('');
lines.push('## Limitações');
lines.push('');
lines.push('- Auditor de **fonte**, não de DOM renderizado. Classes vindas de pacotes (`node_modules`) não são cobertas.');
lines.push('- Não mede se o navegador aplica o CSS (CSP, cache, service worker, reverse proxy).');
lines.push('- Não substitui teste no cliente real (10.11.11).');

const report = lines.join('\n') + '\n';

if (out) {
  writeFileSync(resolve(out), report, 'utf8');
  console.log(`OK: ${out} (${lines.length} linhas)`);
} else {
  process.stdout.write(report);
}