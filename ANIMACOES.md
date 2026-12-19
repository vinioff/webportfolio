# Animações

## Diagnóstico antes da alteração

Base: commit `4acfd16`. Os efeitos existiam em `style.css:637–672`: quatro `@keyframes`, transições de hover e a classe `.revealing`. O IntersectionObserver em `script.js:77–92` aplicava essa classe e deixava de observar cada alvo.

- **Preferências**. Em `script.js:60–73` e `style.css:708–714`, movimento reduzido ou economia de dados desativavam os efeitos, sem ajuste no site. No Playwright, `reduce` disparou zero eventos. `no-preference` disparou `settle`, `reveal` e `draw` na carga e na rolagem até Formação. Isso confirma o bloqueio nessas condições sem presumir qual opção estava ativa no navegador do usuário.
- **Classes e compatibilidade**. O Playwright observou `.motion-ready` e `.revealing`. O código usava IntersectionObserver, sem `animation-timeline: view()`. As entradas também estavam fora da consulta de hover.
- **Visibilidade**. As entradas começavam com opacidade entre .72 e 1. A foto era estática e as linhas do nome deslocavam 12 px. Os estados eram distintos, mas breves e sutis. A imagem do retrato foi identificada como o LCP em 1440 px, por isso ela deve permanecer opaca durante o novo efeito.

## Efeitos atuais

As demonstrações são referências visuais. A vitrine consultada não declara licença para reutilizar código. A implementação do portfólio é própria e usa `translate`, `scale`, `transform` e opacidade, sem efeitos contínuos.

| Efeito | Seletor | Código | Gatilho | Duração | Easing e referência |
|---|---|---|---|---|---|
| Foto sobe 24 px | `.portrait` | [style.css:749](style.css#L749) | Carga, atraso de 150 ms | 800 ms | `--ease-out`. [Subir e aparecer](https://naocodei.com/free-code-css/#a02) |
| Eyebrow, subtítulo, botões e ponto do nome | `.hero-copy`, `.hero h1 b` | [style.css:753](style.css#L753) | Carga, intervalo de 60 ms, ponto após 300 ms | 450 / 400 ms | `--ease-out` / `--ease-pop`. [Cascata](https://naocodei.com/free-code-css/#a05) |
| Entrada de títulos, textos e cards; pop do ponto | `[data-enter="rise"].is-in` | [style.css:768](style.css#L768) | 15% visível; intervalo de 60 ms por fileira | 450 / 400 ms | `--ease-out` / `--ease-pop`. [Subir e aparecer](https://naocodei.com/free-code-css/#a02) |
| Elevação, zoom da capa e seta | `.project-card` | [style.css:787](style.css#L787) | Hover em dispositivo compatível ou foco em um link do card | 250 ms | `--ease-out`. [Elevar no hover](https://naocodei.com/free-code-css/#a03) |
| Cascata e escala nas habilidades | `.skill-card [data-enter="chip"]` | [style.css:805](style.css#L805) | Primeira entrada, 25 ms entre chips (teto de 12 passos); escala com hover ou foco | 200 ms | `--ease-out`. [Cascata](https://naocodei.com/free-code-css/#a05) |
| Linha, pontos e certificados | `.timeline.is-in`, `.timeline-item.is-in`, `[data-enter="certificate"]` | [style.css:818](style.css#L818) | Entrada na tela; certificados com 50 ms entre itens | 900 / 400 / 450 ms | `--ease-out` e `--ease-pop`. [Linha do tempo](https://naocodei.com/free-code/#j07) |
| Contagem de 50% e 60% | `.motion-count` | [src/motion.js:13](src/motion.js#L13), [style.css:832](style.css#L832) | Primeira entrada das duas métricas | 900 ms | Desaceleração quadrática. [Contador](https://naocodei.com/free-code-css/#a18) |
| Controle de movimento | `.motion-toggle` | [index.html:454](index.html#L454), [src/motion.js:35](src/motion.js#L35) | Clique, toque ou teclado | Imediato | Implementação própria. |

O [motor](src/motion.js#L52) observa com limiar de 15% e margem inferior de -8%, registra a entrada e chama `unobserve`. Sem JavaScript ou com `off`, o texto fica em seu estado final, sem transições. Com o botão, a escolha fica no `localStorage` sob a chave `motion` e prevalece sobre a preferência inicial de movimento ou economia de dados. O leitor de tela recebe os percentuais finais, e a contagem reserva a largura desses valores.

Com Playwright disponível, rode `node qa/motion.cjs` com o preview ativo para testar os dois modos. Acrescente `--record` para gravar os cinco vídeos.

[Hero](evidencias/hero-desktop.webm) · [Rolagem desktop](evidencias/scroll-desktop.webm) · [Rolagem mobile](evidencias/scroll-mobile.webm) · [Hover](evidencias/hover-card.webm) · [Movimento desligado](evidencias/motion-off.webm)

## Orçamento e Lighthouse

| Recurso local | Antes (gzip) | Depois (gzip) | Aumento |
|---|---:|---:|---:|
| JS total, incluindo o bootstrap do HTML | 1.135 B | 2.070 B | 935 B |
| Motor `src/motion.js` | — | 1.098 B | — |
| CSS | 4.962 B | 5.402 B | 440 B |

| Perfil | Performance / Acessibilidade / Boas práticas / SEO | LCP antes → depois | CLS |
|---|---|---|---:|
| Mobile | 98 / 100 / 100 / 100 nas duas versões | 2,329 → 2,329 s | 0 |
| Desktop | 100 / 100 / 100 / 100 nas duas versões | 0,565 → 0,564 s | 0 |

A carga medida no mobile passou de 476.448 para 483.853 bytes. O Lighthouse também aprovou contraste e correspondência entre o nome acessível e o rótulo visível do botão. Em modo desligado, o teste confirmou que o estilo do card fica constante após rolar até ele e que `document.getAnimations()` retorna zero animações.

Na gravação do hero, compare o início com o quadro de 0,8 s para ver a foto assentar e o ponto aparecer. No vídeo de hover, a borda e o zoom do CAT-Assist ficam visíveis a partir de 0,83 s, e o chip HTML responde por volta de 2,5 s. Na rolagem mobile, os percentuais aparecem em contagem por volta de 8,5 s. No vídeo desligado, o botão muda no início e os percentuais chegam ao quadro com seus valores finais.
