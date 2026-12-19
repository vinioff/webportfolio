# Ajustes do portfólio

Branch `feat/portfolio-v2`. Preview local: `npm run preview` em http://127.0.0.1:4173/.

## Logos e decisões

| Item | Decisão e motivo | Como reverter ou trocar |
|---|---|---|
| SENAI · `img/icon.png` · `32de2f0` | Original vermelho sem selo branco, em área ampliada de 62–76 × 30 px. O teste de flood-fill a 1% deixou restos vermelhos no interior das letras e nas bordas sobre os dois fundos. O teste ficou em `src/assets/logos/senai-transparente.png` para referência. | Altere a entrada `SENAI` em `src/data/logos.ts` se houver um PNG transparente já aprovado. |
| SESI · `img/icon2.png` · `32de2f0` | Usei uma cópia de 288 × 93 que retira só a margem transparente. A comparação da área recortada retornou 0 pixels diferentes. | Aponte `SESI` ao PNG de 320 × 320 original. |
| AWS · `img/aws.png` · `05e2e0a`; React e Jupyter · `2bee56a`; Power BI · `1577d13` | PNGs originais usados sem alteração. Os arquivos principais têm pelo menos 96 px de altura. | Troque as respectivas entradas no mapa. |
| Node.js e MySQL · `2bee56a` | SVGs já existentes no projeto, sem edição. | Troque as respectivas entradas no mapa. |
| Screaming Frog | Lucide `scan-search` em #D4D4D8, substituto. | Adicione `src/assets/logos/screaming-frog.png` e rode `npm run build`. O build detecta o PNG e lê suas dimensões. |
| Git e GitHub | Git no chip combinado em #F05032. GitHub isolado tem o símbolo oficial do Simple Icons em branco. As variantes históricas de `1577d13` seguem na árvore. | Troque `Git / GitHub` ou `GitHub` no mapa. |
| Substitutos de marca | Simple Icons: HTML, CSS, JavaScript, PHP, WordPress, PostgreSQL, Python, Excel, Looker, Linux, Docker, Nextcloud, Bash, Analytics, Search Console, Ads, Claude e Figma. Java usa Devicon. Claude identifica o chip de IA que cita a ferramenta. | Troque a entrada individual em `src/data/logos.ts` e rode o build. |
| Símbolos genéricos | Lucide em #D4D4D8 em APIs REST, SQL, ETL, SSH/systemd, CI/CD, SEO, Clarity, Screaming Frog, Scrum/Kanban e Acessibilidade, além dos certificados temáticos. A Clarity do Devicon é outro produto. Os certificados Power BI e Excel usam SENAI como emissor. | Troque o caminho no mapa. |
| Contraste das logos | As cores escuras de Node.js e Jupyter têm partes abaixo de 3:1 sobre o chip. Mantive os arquivos históricos e os nomes ao lado. As duas antigas variantes de GitHub também não foram aplicadas. | Substitua os originais por variantes oficiais aprovadas no mapa. |
| Clarity | Retirei o coletor. `third-party-cookies` falhava por cookies Clarity/Bing. `inspector-issues` falhava pelos avisos do Chrome sobre os mesmos cookies. A mudança desativa a telemetria e os mapas de calor do portfólio. | Restaure a integração sob consentimento prévio e repita as auditorias. |
| Projeto SENAI | Ano omitido do HTML porque não foi confirmado. | Preencha `year` em `tools/projects.json` e rode o build. |

O hero usa fundo sólido. A busca por `background-size`, `backdrop-filter`, `radial-gradient` e `linear-gradient` no CSS retornou zero ocorrências. Inter foi incluída como WOFF2 local com `font-display: swap` e três pesos em uso.

## Verificação

[Capturas antes](qa/rodada-2/antes) · [Capturas depois](qa/rodada-2/depois) · [Efeitos e vídeos](ANIMACOES.md)

O Playwright verificou as larguras 360, 390, 768, 1024 e 1440 px, os tamanhos das imagens, a navegação por Tab, o skip link, o menu e o estado sem JavaScript. O axe passou na checagem de contraste do texto, com parecer separado acima para pixels das logos. Build, lint de sintaxe e HTMLHint passaram.

| Perfil | Estado | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS | Carga inicial |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Mobile | Antes | 97 | 100 | 77 | 100 | 2,33 s | 0 | 500.466 B |
| Mobile | Depois | 98 | 100 | 100 | 100 | 2,33 s | 0 | 476.631 B |
| Desktop | Antes | 100 | 100 | 77 | 100 | 0,52 s | 0 | 563.971 B |
| Desktop | Depois | 100 | 100 | 100 | 100 | 0,54 s | 0 | 577.470 B |

Lighthouse 13.9.1 em Chromium local. Os resultados de LCP variam entre execuções. O valor no desktop subiu 0,02 s nesta comparação. O orçamento mobile de 2,5 s e a meta de 95 nas quatro categorias foram atingidos.

| Arquivo local | Antes (gzip) | Depois (gzip) |
|---|---:|---:|
| JavaScript | 1.131 B | 1.135 B |
| CSS | 4.805 B | 4.949 B |

Os tamanhos gzip usam `gzip -n -9` nos arquivos locais. A carga inicial do Lighthouse inclui fontes, imagens e, no estado anterior, os scripts do Clarity.

## Ajuste final de Certificações

- Cada registro tem `issuer`. O build usa os arquivos existentes de AWS Academy em dois certificados e de SENAI nos outros sete. Os cinco SVGs temáticos dispensados foram removidos.
- Mantive 56 px no desktop após inspecionar o print e 48 px no celular. A altura segue a proporção original e os títulos mantêm o mesmo eixo em cada coluna.
- GitHub aparecia vermelho e com ícone em repouso. As quatro linhas de Contato passaram a usar texto neutro e os mesmos links, com o vermelho no hover.
- Build, lint e Playwright passaram, sem 404 de imagem nem rolagem horizontal. Lighthouse mobile 98/100/100/100 e desktop 100/100/100/100. JS gzip ficou em 1.135 B e CSS gzip passou de 4.949 para 4.962 B.
- Todos os emissores têm logo e o ajuste foi concluído. Para trocar um arquivo, edite o emissor em `src/data/logos.ts` e rode o build.

## Rodada final de animações

- O diagnóstico reproduziu zero animações com a preferência reduzida e confirmou as entradas sob a preferência padrão. O modo escolhido agora fica salvo em `localStorage`.
- O hero, as seções, os cards, os chips, a formação e os números ganharam efeitos acionados na entrada, no hover ou no foco. A foto permanece opaca desde o começo para preservar o LCP.
- Sem JavaScript ou com movimento desligado, o conteúdo fica no estado final. O Playwright mediu mudança no estilo de um card com movimento e estabilidade com o controle desligado.
- As áreas de toque dos links verificados têm pelo menos 44 px. O teste conferiu o foco, os alts de fotos e projetos, `pt-BR`, a lista de certificados e reflow de 640 px como equivalente ao espaço de uma janela de 1280 px com zoom de 200%.
- Lighthouse mobile 98/100/100/100 e desktop 100/100/100/100, iguais à rodada anterior. LCP de 2,33 s e 0,56 s, respectivamente. CLS 0 em ambos.
- JS local gzip 1.135 → 2.070 B e CSS 4.962 → 5.402 B. O motor isolado pesa 1.098 B gzip. A carga inicial mobile ficou em 484 KB.
- Conferi os cinco vídeos. O sinal mais forte é a borda do card no hover; os efeitos de entrada continuam contidos. Timestamps, parâmetros, referência e links estão em [ANIMACOES.md](ANIMACOES.md).
- Preview ativo em http://127.0.0.1:4173/. Build, lint e testes Playwright aprovados. As logos históricas escuras continuam documentadas na seção anterior.
