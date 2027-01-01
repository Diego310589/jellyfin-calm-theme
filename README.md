# Jellyfin Calm Theme

Tema CSS para Jellyfin, com base calma, baixa saturação e foco em conforto visual. O projeto começa conservador: tokens de cor/design, ajustes leves de fundo, cartões, cabeçalho, foco e acessibilidade — para a gente aperfeiçoar com o tempo.

> Status: tema para **Jellyfin 10.11.11 (interface web)**, com cobertura de header, drawer, cards, listas, detalhe, player, diálogos e formulários, mais script opcional de trailer de fundo. Não está validado em todas as versões/clientes do Jellyfin. Teste primeiro em um perfil e mantenha uma forma de remover o CSS rapidamente.

## Link de importação

Depois que o repositório estiver público, use o link jsDelivr no campo Custom CSS do Jellyfin:

```css
@import url("https://cdn.jsdelivr.net/gh/Diego310589/jellyfin-calm-theme@main/jellyfin-calm-theme.css");
```

O repositório é público: **https://github.com/Diego310589/jellyfin-calm-theme**

O jsDelivr serve o CSS porque o repositório é público. Se você preferir um repositório privado, o import não funcionará via jsDelivr; nesse caso, será necessário servir o CSS de um endereço público ou hospedado por você.

### Pinagem e cache

`@main` serve o CSS mais recente, mas o jsDelivr cacheia por horas: depois de uma edição você pode ver a versão velha por um tempo. O caminho de diagnóstico é o purge:

```
https://purge.jsdelivr.net/gh/Diego310589/jellyfin-calm-theme@main/jellyfin-calm-theme.css
```

Para estabilidade, prefira pinar por tag. As tags `v0.1.0` e `v0.2.0` já estão publicadas no remoto e o jsDelivr serve o caminho pinado:

```css
@import url("https://cdn.jsdelivr.net/gh/Diego310589/jellyfin-calm-theme@v0.2.0/jellyfin-calm-theme.css");
```

`@main` continua útil para acompanhar mudanças, mas uma tag não muda sozinha — para um servidor que você quer previsível, use a tag.

## Instalação

1. Escolha o escopo:
   - **Todo o servidor:** Dashboard → **Branding** → Custom CSS (caminho confirmado no código do 10.11.11: `src/apps/dashboard/routes/branding/index.tsx`, string `LabelCustomCss`).
   - **Só o seu perfil:** há também um campo Custom CSS por usuário (`useUserSettings`). O "Custom CSS local por cliente" (`LabelLocalCustomCss`) aparece apenas no app **experimental**, não na interface estável.
2. Cole a linha `@import` e salve.
3. Recarregue com hard refresh (Ctrl/Cmd + Shift + R) ou reinicie o cliente/app, conforme o caso.
4. Teste home, biblioteca, detalhe e player no navegador do PC/notebook e, se usar, no app Android oficial. Se algo quebrar, remova a linha do Custom CSS para voltar ao anterior.

Se você usa reverse proxy/CSP, o navegador pode bloquear o CDN. Nesse caso, permita `cdn.jsdelivr.net` no `style-src` (ou sirva o CSS localmente). Sem isso, o tema pode não carregar.

## Matriz de clientes

O Custom CSS do Jellyfin alcança a **interface web**. Clientes nativos normalmente não recebem esse CSS.

| Cliente | Recebe o Custom CSS? | Situação |
|---|---|---|
| Web em PC/notebook (10.11.11) | Sim | Auditoria de seletores feita; harness estático montado |
| Celular Android — app oficial | Sim | O app carrega a interface web do servidor (WebView); Custom CSS e script injetado acompanham. Verificado em 2027-01-01: foi preciso limpar o cache do app para o `index.html` novo ser carregado |
| Fire TV Stick HD — app oficial | Não | App nativo (Android TV): não carrega a interface web, nem CSS customizado, nem script injetado |

A regra prática: cliente que carrega a interface web do servidor recebe tema e script; cliente nativo, não. Um "não mudou nada" na Fire TV é limitação do cliente, não defeito do tema.

## Cores base

A paleta usa tons frios/neutralizados e um acento mint/teal, sem cores neon:

- Fundo: `#0f151b`
- Superfície: `#18222b`
- Texto: `#dce4ea`
- Texto secundário: `#a7b4be`
- Borda: `#2a3642`
- Acento: `#79d9c3`
- Foco: `#93e6d6`

O objetivo é contraste confortável e menos cansaço visual, não um tema “cristal” pesado. Os tokens estão no topo do CSS; mudar ali é o caminho mais simples para ajustar a cara do tema.

## Estado de verificação

- **Auditoria de seletores** em `docs/selectors-10.11.11.md`, gerada por `tools/audit-selectors.mjs` a partir do tarball oficial da tag `v10.11.11` (SHA do tarball: `b0208cb217d4584a8fd238b414ea77ba50e299c40ef16c3bc2c362545a7d0029`; 881 arquivos de `src/` escaneados).
- **Presentes na fonte:** `.skinHeader` (40 ocorrências / 17 arquivos), `.visualCardBox` (35 / 7), `.cardBox` (34 / 11), `.listItem` (32 / 13), `.cardPadder` (16), `.dialog` (10 / 10), `.mainDrawer` (8 / 8), `.skinHeader-withBackground` (7 / 7), `.sectionTitle` (6 / 3), `.itemDetailPage` (4 / 2).
- **Ausentes na fonte:** `.cardBoxpressed`, `.cardHighlighting`, `.card-focusable` (0 ocorrências) — as regras correspondentes não têm alvo na versão auditada.
- **Correção de auditoria:** a primeira rodada listava `.skinHeaderwithbackground` como ausente; o nome real é `.skinHeader-withBackground` (com hífen) e ele **existe**. O erro era da lista de busca, não do Jellyfin.
- **Guarda de seletores:** `tools/check-selectors.mjs` extrai as classes do CSS e confere cada uma na fonte; falha (exit 1) se alguma não tiver alvo. Rodar após qualquer mudança de seletor ou de versão do Jellyfin.
- **Sem variáveis CSS nativas** (`--*`) definidas em `src/styles` ou `src/components` nessa versão; o namespace `--calm-*` não colide com o que o cliente já expõe.
- **Injeção:** `src/components/CustomCss.tsx` renderiza `<style>` inline; `AppLayout` monta `AppBody` → `Outlet` → `ThemeCss` → `CustomCss`. O CSS customizado vem depois do tema, o que favorece a ordem de cascata (regras iguais vencem pela ordem).
- **Harness:** `preview/harness.html` é scaffold estático, **não é** o Jellyfin. Verificação estática feita: o link resolve para `jellyfin-calm-theme.css` (5280 bytes), as regras `.cardBox`/`.skinHeader` existem no CSS e as chaves estão balanceadas (37/37). Aplicação visual no navegador **não foi conferida** — o browser de teste não subiu neste ambiente (Chromium sem `libnspr4`).
- **CDN:** link jsDelivr responde HTTP 200 com sha256 idêntico ao arquivo local (verificado antes desta rodada).
- **Cobertura ampliada (rodada 2):** header, drawer, cards (container, imagem, texto, overlay), listas, seção, detalhe, player, diálogo e formulários — 39 classes, todas com alvo confirmado na fonte. Paleta inalterada; nenhum valor de cor solto fora de `:root`; `!important` apenas no bloco `prefers-reduced-motion`; hover isolado em `@media (hover: hover) and (pointer: fine)`.

## Diagnóstico: “não aplicou”

Três causas produzem a mesma tela para o usuário e se diagnosticam de formas diferentes:

1. **Bloqueio/entrega:** CSP ou reverse proxy bloqueando `cdn.jsdelivr.net`; ou o navegador/serviço servindo o CSS antigo. Cheque no DevTools: a requisição do CSS deve ser 200 e aparecer no `<head>`/estilo inline.
2. **Cache:** jsDelivr com `@main`, service worker do próprio Jellyfin ou cache do navegador. Use o purge acima + hard refresh.
3. **Seletor/versão:** a classe existe na fonte mas não no DOM renderizado da sua versão, ou foi renomeada. Confira `docs/selectors-10.11.11.md` e inspecione o elemento no navegador.

## Estrutura

- `jellyfin-calm-theme.css` — base CSS, tokens e primeiros ajustes.
- `jellyfin-background-trailer.js` — trailer do YouTube em background nas páginas de detalhes (opcional, requer File Transformation ou JS Injector).
- `README.md` — instalação, cores, uso e próximos passos.
- `docs/selectors-10.11.11.md` — auditoria de seletores da 10.11.11 (com proveniência).
- `tools/audit-selectors.mjs` — regenera a auditoria a partir de um checkout local do jellyfin-web.
- `tools/check-selectors.mjs` — confere cada classe do CSS na fonte e falha se alguma não tiver alvo.
- `preview/harness.html` — scaffold estático para ver cascata e foco (proxy, não réplica).
- `tests/background-trailer.test.mjs` — testes do script de trailer (autenticação, reduced-motion, pausa em aba oculta) com `node --test`.
- `CHANGELOG.md` — registro de mudanças.
- `LICENSE` — MIT.

## Background Trailer (opcional)

O arquivo `jellyfin-background-trailer.js` adiciona trailers do YouTube em background nas páginas de detalhes de **Filmes** e **Séries**. O vídeo toca mudo por padrão, com botão para ativar o som.

### Pré-requisitos

- **File Transformation** ou **JS Injector** instalado no Jellyfin (para injetar o script no `index.html`).
- Itens com trailer do YouTube linkado nos metadados (`RemoteTrailers`).

### Instalação

Método recomendado: **File Transformation**, sem editar arquivos do servidor.
Editar o `index.html` na mão funciona, mas a atualização do Jellyfin sobrescreve
o arquivo e o script some; a transformação é reaplicada em memória a cada carga.

1. No Jellyfin, abra **Dashboard → Plugins → File Transformation**.
2. Adicione uma transformação manual:
   - **Filename Pattern:** `index.html`
   - **Search String:** `</body>`
   - **Replacement String:**
     ```html
     <script src="https://cdn.jsdelivr.net/gh/Diego310589/jellyfin-calm-theme@<commit-ou-tag>/jellyfin-background-trailer.js"></script></body>
     ```
   Substitua `<commit-ou-tag>` por um commit ou tag publicado
   (ex.: `@85952b8`). Pinar evita surpresa: `@main` acompanha o
   repositório, com cache do jsDelivr, e muda sem você pedir.
3. Salve e recarregue a página do Jellyfin com hard refresh (Ctrl+F5).
   Não precisa reiniciar o servidor.
4. Abra a página de detalhes de um filme ou série com trailer do YouTube
   nos metadados e aguarde o `startDelay` (2,5 s por padrão).

### Desinstalação

Remova a transformação manual no **Dashboard → Plugins → File
Transformation** e salve. Recarregue a página (Ctrl+F5); no app Android,
limpe o cache do app. O trailer de fundo some sem tocar nos arquivos do
servidor. Para remover também o tema, apague a linha `@import` do Custom
CSS (Branding ou perfil).

Alternativa manual (não recomendada): copiar o arquivo para a pasta web
(`/usr/share/jellyfin/web/` em bare-metal, `/jellyfin-web/` no Docker oficial),
adicionar `<script src="/jellyfin-background-trailer.js"></script>` antes de
`</body>` no `index.html` e reiniciar o Jellyfin. Repetir após cada atualização.

### Configuração

Edite as variáveis no topo do script:

```javascript
var CONFIG = {
  mediaTypes: ['Movie', 'Series'],    // Tipos que terão trailer
  startDelay: 2500,                    // Delay antes de iniciar (ms)
  backdropOpacity: 0.6,                // Opacidade (0.0 a 1.0)
  fadeIn: true,                        // Fade-in ativado
  fadeDuration: 1200,                  // Duração do fade (ms)
  soundButtonPosition: 'bottom-right', // Posição do botão de som
  respectReducedMotion: true           // Acessibilidade
};
```

### Como funciona

- Detecta páginas de detalhe via hash (`#/details?id=...`).
- Busca o trailer YouTube via API do Jellyfin (`/Users/{userId}/Items/{itemId}?Fields=RemoteTrailers,Type`), autenticando pelo `window.ApiClient` do cliente web (fallback: `jellyfin_credentials` no `localStorage`).
- Renderiza o vídeo como background (position: fixed, z-index: 0).
- Mudo por padrão; botão 🔇/🔊 no canto inferior direito para ativar som.
- Fade-in após `startDelay` milissegundos.
- Loop: reinicia quando o trailer termina.
- Limpeza automática ao sair da página de detalhe.
- Com `prefers-reduced-motion: reduce`, o trailer não é carregado nem toca.
- Pausa quando a aba fica oculta e retoma ao voltar.
- Player pelo domínio `youtube-nocookie.com`.
- Vale para todos os perfis: a injeção é no servidor e cada sessão usa o próprio token, respeitando as permissões do perfil.

### Troubleshooting

| Problema | Causa | Solução |
|----------|-------|---------|
| Trailer não aparece | Item sem `RemoteTrailer` do YouTube | Verifique os metadados do item |
| Trailer não aparece | Script não injetado | Confirme a transformação no File Transformation e recarregue com Ctrl+F5 |
| Trailer não aparece | Console mostra `UserId nao encontrado` | Sessão não autenticada no cliente web; faça login e recarregue |
| Erro no console | YouTube API bloqueada | Verifique CSP/reverse proxy |
| Som não funciona | Autoplay bloqueado | Clique na página antes de usar o botão de som |

## Como personalizar

1. Faça um backup do CSS atual do Jellyfin (ou anote a linha atual).
2. Copie o arquivo para um ambiente de trabalho/versionamento.
3. Ajuste primeiro os tokens (`--calm-*`), não seletores soltos.
4. Faça mudanças pequenas e teste uma por vez: cartões, header, player, detalhes — no navegador do PC/notebook e no app Android, se usar.
5. Evite `!important` generalizado; se precisar, escopo mínimo e motivo documentado.
6. Não remova foco/controles/acessibilidade para “limpar” a interface.
7. Teste com bibliotecas grandes e transcode; `backdrop-filter`/blur é caro.
8. Versione e registre a versão do Jellyfin/cliente testada.

O CSS não modifica arquivos internos do Jellyfin, não adiciona JS e não depende de fontes externas. É uma base para evoluir por CSS (e, se necessário, plugins/temas maduros).

## Próximos passos

- Um bloco visual por vez: player/controles, continue watching/next up, detalhe e episódios — sempre via tokens, sem `!important` em massa.
- Envolver efeitos de hover em `@media (hover: hover) and (pointer: fine)` (defensivo: nem todo navegador tem ponteiro) e garantir affordance por `:focus-visible`.
- Fixar a versão do CSS em vez de `@main` quando estabilizar.
- Testar no cliente real (10.11.11) e registrar o resultado; o harness não substitui isso.

## Histórico e autoria

Os commits iniciais têm autor `Dionísio <dionisio@users.noreply.github.com>`; os commits desta rodada saem com `Diego <Diego310589@users.noreply.github.com>`. O histórico publicado não foi reescrito sem pedido explícito.

## Licença

MIT. Veja `LICENSE`. Este projeto não é afiliado à Jellyfin; fornecemos uma base de CSS, sem garantia de compatibilidade com todas as versões/clientes.
