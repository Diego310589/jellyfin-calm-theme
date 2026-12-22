<!-- Gerado por tools/audit-selectors.mjs — não editar à mão. -->
# Auditoria de seletores — Jellyfin v10.11.11

## Proveniência

- Checkout analisado: `/home/hermes/.hermes/profiles/dedalo/cache/scratch/jellyfin-web-10.11.11`
- Tag: `v10.11.11`
- SHA/tarball: `b0208cb217d4584a8fd238b414ea77ba50e299c40ef16c3bc2c362545a7d0029`
- Arquivos escaneados em `src/`: 881
- Variáveis CSS definidas em scss/css: 0
- Método: busca literal do seletor como token de classe em `src/` (sem contar substrings como `.cardBox` dentro de `.cardBoxpressed`).
- Não é inspeção de DOM renderizado.

## Tabela

| Seletor | Ocorrências | Arquivos | Veredito |
|---|---:|---|---|
| `.skinHeader` | 40 | 17 | ativo (header) |
| `.skinHeader-withBackground` | 7 | 7 | presente |
| `.cardBox` | 34 | 11 | ativo (cartão base) |
| `.cardBoxpressed` | 0 | 0 | não encontrado em src/ |
| `.cardHighlighting` | 0 | 0 | não encontrado em src/ |
| `.card-focusable` | 0 | 0 | não encontrado em src/ |
| `.visualCardBox` | 35 | 7 | ativo (cartão visual/backdrop) |
| `.itemDetailPage` | 4 | 2 | presente — escopo a confirmar |
| `.mainDrawer` | 8 | 8 | presente |
| `.sectionTitle` | 6 | 3 | presente |
| `.listItem` | 32 | 13 | presente |
| `.dialog` | 10 | 10 | presente |

## Variantes ausentes (importante)

Se a variante não aparece na fonte, a regra correspondente do tema **não tem alvo**: não "quebra", apenas não estampa.

| Variante | Ocorrências | Leitura |
|---|---:|---|
| `.cardBoxpressed` | 0 | sem alvo na fonte |
| `.cardHighlighting` | 0 | sem alvo na fonte |
| `.card-focusable` | 0 | sem alvo na fonte |

## CSS variáveis nativas

Nenhuma variável `--*` definida em `src/styles` ou `src/components` na versão analisada. O tema usa o namespace próprio `--calm-*` — não há conflito a resolver por variáveis oficiais.

## Ponto de injeção do Custom CSS

Marcações encontradas:

- CustomCss em src/apps/dashboard/routes/branding/index.tsx
- CustomCss em src/apps/experimental/AppLayout.tsx
- CustomCss em src/apps/experimental/features/preferences/components/DisplayPreferences.tsx
- CustomCss em src/apps/experimental/features/preferences/hooks/useDisplaySettings.ts
- CustomCss em src/apps/experimental/features/preferences/types/displaySettingsValues.ts
- CustomCss em src/apps/stable/AppLayout.tsx
- CustomCss em src/components/CustomCss.tsx
- CustomCss em src/components/displaySettings/displaySettings.js
- CustomCss em src/hooks/useUserSettings.tsx
- CustomCss em src/scripts/settings/userSettings.js
- LabelCustomCss em src/apps/dashboard/routes/branding/index.tsx
- LabelCustomCss em src/apps/experimental/features/preferences/components/DisplayPreferences.tsx
- LabelLocalCustomCss em src/apps/experimental/features/preferences/components/DisplayPreferences.tsx
- Branding em src/apps/dashboard/components/drawer/sections/ServerDrawerSection.tsx
- Branding em src/apps/dashboard/features/branding/api/useBrandingOptions.ts
- Branding em src/apps/dashboard/routes/branding/index.tsx
- Branding em src/components/CustomCss.tsx
- Branding em src/constants/branding.ts
- Branding em src/controllers/session/login/index.js
- Branding em src/scripts/autoBackdrops.js

> O cliente injeta o CSS como `<style>` inline renderizado pelo `AppLayout` (depois de `AppBody` e `ThemeCss`). Isso favorece a ordem de cascata (regras iguais vencem pela ordem), mas não compensa seletor inexistente nem `!important` do bundle.

## Limitações

- Auditor de **fonte**, não de DOM renderizado. Classes vindas de pacotes (`node_modules`) não são cobertas.
- Não mede se o navegador aplica o CSS (CSP, cache, service worker, reverse proxy).
- Não substitui teste no cliente real (10.11.11).
