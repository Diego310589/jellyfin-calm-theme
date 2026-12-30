# Changelog

Todas as mudanças relevantes deste projeto. Formato inspirado em Keep a Changelog; versões semânticas.

## [0.2.1] — 2026-12-30

Correção de volume: removido o reestilizador de `.nowPlayingPage` (fundo/color) que podia invisibilizar ou impedir o controle de volume/OSD da página de reprodução. A página volta ao CSS nativo do Jellyfin; as demais regras e a paleta permanecem.

### Corrigido
- `.nowPlayingPage` — regra removida para preservar o controle de volume/OSD; a página usa o CSS nativo.

### Verificado
- `tools/check-selectors.mjs`: todos os seletores restantes têm alvo na fonte v10.11.11 (exit 0).
- CSS: 5349 bytes, 36 chaves balanceadas (36/36), `!important` apenas no bloco `prefers-reduced-motion`.
- `preview/harness.html` aponta para o CSS atualizado.

## [0.2.0] — 2026-12-22

Cobertura ampliada, **paleta inalterada**.

### Adicionado
- Regras para drawer (`.mainDrawer`, `.mainDrawer-scrollContainer`, `.drawerContent`, `.mainDrawerButton`).
- Cards: `.cardPadder`, `.cardContent`, `.cardImageContainer`, `.cardText`, `.cardText-first`, `.cardText-secondary`, `.cardFooter`, `.cardOverlayButton`, `.cardOverlayButtonIcon`.
- Listas/seção/detalhe: `.sectionTitle`, `.headerHomeButton`, `.listItem`, `.itemDetailPage`, `.detailPagePrimaryContent`, `.detailImageContainer`, `.countIndicator`, `.indicatorIcon`.
- Player: `.nowPlayingPage`.
- Diálogos/formulários: `.dialog`, `.formDialogHeader`, `.formDialogFooter`, `.infoBanner`, `.inputLabel`, `.fieldDescription`, `.emby-input`, `.emby-textarea`, `.emby-button`, `.button-flat`, `.emby-tab-button`, `.emby-tab-button-active`, `.itemProgressBarForeground`.
- `tools/check-selectors.mjs` — confere cada classe do CSS na fonte do jellyfin-web e falha se alguma não tiver alvo.

### Corrigido
- `.skinHeader-withBackground` (hífen) passou a ser auditado; a rodada anterior listava o nome errado `.skinHeaderwithbackground` e o marcava como ausente por engano.
- Hover de card/lista/drawer isolado em `@media (hover: hover) and (pointer: fine)`, para não "grudar" em toque e TV.

### Verificado
- `tools/check-selectors.mjs`: 39 classes do CSS, todas com alvo na fonte v10.11.11 (exit 0).
- CSS: chaves balanceadas (37/37), nenhum valor hexadecimal fora de `:root`, `!important` apenas no bloco `prefers-reduced-motion`.
- Tags `v0.1.0` e `v0.2.0` publicadas no remoto; jsDelivr serve o caminho pinado (`@v0.1.0` = 2513 bytes, `@v0.2.0` = 5280 bytes, sha256 idêntico ao disco).

### Não verificado
- Aplicação visual no cliente real. O browser deste ambiente não sobe (Chromium sem `libnspr4`), então a conferência é estática.

## [0.1.0] — 2026-12-20

Baseline consolidado para o cliente web do **Jellyfin 10.11.11**, sem alteração de visual.

### Adicionado
- `docs/selectors-10.11.11.md` — auditoria de seletores contra a tag `v10.11.11` (fonte: tarball oficial, SHA registrado).
- `tools/audit-selectors.mjs` — regenera a auditoria a partir de um checkout local do jellyfin-web; sai com `SKIP` se não houver `--dir`.
- `preview/harness.html` — andaime estático com as classes reais (`skinHeader`, `cardBox`, `visualCardBox`, `itemDetailPage`), rotulado como proxy e não como réplica do Jellyfin.
- README — matriz de clientes, diagnóstico de "não aplicou", nota de autoria e pinagem de versão.

### Verificado
- Seletores ativos na 10.11.11: `.skinHeader` (40 ocorrências / 17 arquivos), `.cardBox` (34 / 11), `.visualCardBox` (35 / 7), `.itemDetailPage` (4 / 2).
- Variantes ausentes na fonte: `.skinHeaderwithbackground`, `.cardBoxpressed`, `.cardHighlighting`, `.card-focusable` (0 ocorrências) — as regras correspondentes não têm alvo.
- Nenhuma variável CSS nativa (`--*`) definida em `src/styles` ou `src/components` nessa versão; o namespace `--calm-*` não colide.
- Ponto de injeção: `src/components/CustomCss.tsx` renderiza `<style>` inline; `AppLayout` monta `AppBody` → `Outlet` → `ThemeCss` → `CustomCss`.
- Link jsDelivr: HTTP 200, SHA256 idêntico ao arquivo local.
- Harness: verificação **estática** (não visual) — o link `../jellyfin-calm-theme.css` resolve para o arquivo local (2492 bytes), o CSS tem regras `.cardBox`/`.skinHeader` e as chaves estão balanceadas. O browser de teste não subiu neste ambiente (Chromium sem `libnspr4`), então aplicação visual no harness **não foi conferida**.

### Escopo de clientes
Confirmado com Diego: celular e Fire TV Stick HD usam o **app oficial**, que não recebe Custom CSS. O único alvo em escopo é a interface web (PC/notebook). Se um dia for necessário o mesmo visual nesses clientes, o caminho é o navegador (ex.: Silk no Fire TV), não o app.

### Não verificado
- Comportamento real no cliente 10.11.11 no navegador (PC/notebook) — pendente.
- Nenhuma mudança visual foi feita nesta rodada.

### Histórico
Commits anteriores têm autor `Dionísio <dionisio@users.noreply.github.com>`; commits desta rodada saem com `Diego <Diego310589@users.noreply.github.com>`. Histórico publicado não foi reescrito.