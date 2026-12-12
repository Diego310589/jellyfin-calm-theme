# Jellyfin Calm Theme

Tema CSS inicial para Jellyfin, com uma base calma, baixa saturação e foco em conforto visual. O projeto começa conservador: tokens de cor/design, ajustes leves de fundo, cartões, cabeçalho, foco e acessibilidade — para a gente aperfeiçoar com o tempo.

> Status: esboço inicial. Não está validado em todas as versões/clientes do Jellyfin. Teste primeiro em um perfil e mantenha uma forma de remover o CSS rapidamente.

## Link de importação

Depois que o repositório estiver público, use o link jsDelivr no campo Custom CSS do Jellyfin:

```css
@import url("https://cdn.jsdelivr.net/gh/SEU-USUARIO/jellyfin-calm-theme@main/jellyfin-calm-theme.css");
```

Substitua `SEU-USUARIO` pelo seu usuário/org. O link final será informado após a criação do repositório.

O repositório precisa ser público para o jsDelivr servir o CSS. Se você preferir um repositório privado, o import não funcionará via jsDelivr; nesse caso, será necessário servir o CSS de um endereço público ou hospedado por você.

## Instalação

1. Escolha o escopo:
   - **Todo o servidor:** Dashboard → General (ou Branding, em versões mais recentes) → Custom CSS.
   - **Só o seu perfil:** User → Profile/Display → Custom CSS (onde disponível no seu cliente/versão).
2. Cole a linha `@import` e salve.
3. Recarregue com hard refresh (Ctrl/Cmd + Shift + R) ou reinicie o cliente/app, conforme o caso.
4. Teste home, biblioteca, detalhe, player, mobile e TV. Se algo quebrar, remova a linha do Custom CSS para voltar ao anterior.

Se você usa reverse proxy/CSP, o navegador pode bloquear o CDN. Nesse caso, permita `cdn.jsdelivr.net` no `style-src` (ou sirva o CSS localmente). Sem isso, o tema pode não carregar.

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

## Estrutura

- `jellyfin-calm-theme.css` — base CSS, tokens e primeiros ajustes.
- `README.md` — instalação, cores, uso e próximos passos.
- `LICENSE` — MIT.

## Como personalizar

1. Faça um backup do CSS atual do Jellyfin (ou anote a linha atual).
2. Copie o arquivo para um ambiente de trabalho/versionamento.
3. Ajuste primeiro os tokens (`--calm-*`), não seletores soltos.
4. Faça mudanças pequenas e teste uma por vez: cartões, header, player, detalhes, mobile/TV.
5. Evite `!important` generalizado; se precisar, escopo mínimo e motivo documentado.
6. Não remova foco/controles/acessibilidade para “limpar” a interface.
7. Teste com bibliotecas grandes, transcode e TV/mobile; `backdrop-filter`/blur é caro.
8. Versione e registre a versão do Jellyfin/cliente testada.

O CSS não modifica arquivos internos do Jellyfin, não adiciona JS e não depende de fontes externas. É uma base para evoluir por CSS (e, se necessário, plugins/temas maduros).

## Próximos passos

- Modo claro (se quiser) e teste de contraste.
- Ajustes de player, cards de continuação, páginas de detalhe e lista de episódios.
- Mobile/TV e performance.
- Add-ons opcionais (logos, gradientes, etc.), sempre com separação/clareza.
- Pinagem de versão do CSS em vez de `@main`, quando estabilizar.

## Licença

MIT. Veja `LICENSE`. Este projeto não é afiliado à Jellyfin; fornecemos uma base de CSS, sem garantia de compatibilidade com todas as versões/clientes.