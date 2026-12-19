# Animações

## Diagnóstico antes da alteração

Base: commit `4acfd16`. Os efeitos existiam em `style.css:637–672`: quatro `@keyframes`, transições de hover e a classe `.revealing`. O IntersectionObserver em `script.js:77–92` aplicava essa classe e deixava de observar cada alvo.

- **Preferências**. Em `script.js:60–73` e `style.css:708–714`, movimento reduzido ou economia de dados desativavam os efeitos, sem ajuste no site. No Playwright, `reduce` disparou zero eventos. `no-preference` disparou `settle`, `reveal` e `draw` na carga e na rolagem até Formação. Isso confirma o bloqueio nessas condições sem presumir qual opção estava ativa no navegador do usuário.
- **Classes e compatibilidade**. O Playwright observou `.motion-ready` e `.revealing`. O código usava IntersectionObserver, sem `animation-timeline: view()`. As entradas também estavam fora da consulta de hover.
- **Visibilidade**. As entradas começavam com opacidade entre .72 e 1. A foto era estática e as linhas do nome deslocavam 12 px. Os estados eram distintos, mas breves e sutis. A imagem do retrato foi identificada como o LCP em 1440 px, por isso ela deve permanecer opaca durante o novo efeito.

Todos os efeitos usam implementações próprias. A vitrine Não Codei descreve os efeitos e demonstra seu uso. A página consultada não indica licença de reutilização para os trechos. O projeto usa as demonstrações como referência visual, com CSS e JavaScript escritos para o portfólio.

| Efeito | Onde | Gatilho | Duração | Easing | Código | Origem e licença |
|---|---|---|---:|---|---|---|
| Deslize do nome por linha | Hero | Primeira carga, com 60 ms entre linhas | 420 ms | `--ease` | [CSS](style.css#L633) | [Revelar palavras](https://naocodei.com/free-code/#j16). Referência visual, licença de código não indicada. |
| Entrada suave | Títulos e cards de projeto | Primeira interseção com a janela | 420 ms | `--ease` | [CSS](style.css#L639), [gatilho](script.js#L78) | [Subir e aparecer](https://naocodei.com/free-code-css/#a02). Referência visual, licença de código não indicada. |
| Cascata das logos | Habilidades | Entrada do card, alternando 0 e 60 ms | 240 ms | `--ease` | [CSS](style.css#L645), [gatilho](script.js#L78) | [Cascata](https://naocodei.com/free-code-css/#a05). Referência visual, licença de código não indicada. |
| Linha que se desenha | Formação | Primeira interseção | 550 ms | `--ease` | [CSS](style.css#L651), [gatilho](script.js#L78) | [Linha do tempo](https://naocodei.com/free-code/#j07). Referência visual, licença de código não indicada. |
| Elevação de 4 px | Cards de projeto | Ponteiro sobre o card | 240 ms | `--ease` | [CSS](style.css#L661) | [Elevar no hover](https://naocodei.com/free-code-css/#a03). Referência visual, licença de código não indicada. |
| Elevação e escala curta | Logos de habilidades | Ponteiro sobre o chip | 240 ms | `--ease` | [CSS](style.css#L661) | [Entrar crescendo](https://naocodei.com/free-code-css/#a04). Referência visual, licença de código não indicada. |

A curva é `cubic-bezier(.2, .75, .25, 1)`. A foto do hero fica estática e o nome mantém opacidade total desde o primeiro quadro. Entradas disparam uma vez via IntersectionObserver. As duas interações de ponteiro só se aplicam a dispositivos com hover e ponteiro fino. A classe de preferência reduzida desativa animações, transições e rolagem suave.

[Carregamento do hero](evidencias/01-carregamento-hero-desktop.webm) · [Rolagem desktop](evidencias/02-rolagem-desktop.webm) · [Rolagem mobile](evidencias/03-rolagem-celular.webm) · [Hover](evidencias/04-hover-cartao-e-logo.webm) · [Movimento reduzido](evidencias/05-movimento-reduzido.webm)
