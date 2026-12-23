# Near-Earth Asteroids Tracker ☄️

**[▶ Demo ao vivo](https://vinimartins.github.io/NasaProject/)** · React + TypeScript + Three.js · dados da [NASA NeoWs API](https://api.nasa.gov/)

Interface que mostra as aproximações de asteroides à Terra nos próximos 7 dias: um radar 3D com a Terra no centro, os planetas em escala, a próxima passagem em destaque e a lista completa filtrável — pensada para abrir rápido e não estourar o limite da API da NASA.

> **English:** a React + TypeScript + Three.js tracker for near-Earth asteroid approaches over the next 7 days, powered by NASA's NeoWs API, with a 3D radar, countdown, filters, CSV export and an aggressive cache layer that keeps it fast and rate-limit friendly. [Live demo](https://vinimartins.github.io/NasaProject/).

## O que você vê

- **Radar 3D** (Three.js): Terra procedural no centro, anel da Lua, órbitas inclinadas, planetas em escala com interruptor, pontos clicáveis por asteroide e "play" da semana animando as passagens.
- **Fundo estelar interativo**: o ponteiro vira um cometa que persegue o mouse — efeito só no fundo livre, sem pesar sobre os cards.
- **Próxima passagem em destaque**, com contagem regressiva.
- **Lista completa**: busca, ordenação, filtro por dia, só potencialmente perigosos e favoritos.
- **Gráfico de aproximações por dia** e **detalhes orbitais NASA/JPL** por asteroide, com comparação de tamanho e velocidade.
- **Exportação CSV** dos resultados filtrados.
- Horários em `America/Sao_Paulo` e layout responsivo (desktop e celular ~390px).

## Por que não quebra no limite da NASA (429)

A chave pública `DEMO_KEY` tem limite baixo, então o cliente foi desenhado para gastar o mínimo de requisições (`src/services/api.ts`):

- **Cache-first com stale-while-revalidate**: havendo cache, a tela abre na hora; a atualização em segundo plano só acontece se o cache passou de 12h ou virou o dia.
- **Dedupe** de chamadas simultâneas e entre abas (lock em `localStorage`).
- **Backoff exponencial com jitter** ao receber 429 (30min → 1h → 2h), sem retry em rajada.
- **Fallback para a última resposta boa** quando a NASA limita ou falha.
- **Detalhe orbital com cache persistente de 30 dias** por asteroide.

## Stack e arquitetura

| Camada | Tecnologia |
| --- | --- |
| UI | React 17 + TypeScript, styled-components |
| 3D | Three.js (radar, Terra procedural, fundo estelar) |
| Dados | NASA NeoWs (`/neo/rest/v1/feed` e `/neo/{id}`) |
| Testes | Jest + Testing Library |
| Build/deploy | Create React App → GitHub Pages |

```
src/
  domain/       regras puras (asteroides, planetas) + testes
  services/     cliente NeoWs com cache, dedupe e backoff + testes
  components/   Radar3D, StellarBackground, Dashboard, tabela, destaque
  AsteroidContext.tsx   estado compartilhado
```

Domínio e serviços não dependem da UI: a lógica de órbita, filtros e cache é testável isolada.

## Rodar localmente

```bash
npm install
npm start
```

Sem configuração, usa a `DEMO_KEY` pública (limite baixo). Para uso contínuo, crie `.env.local` com sua chave gratuita de [api.nasa.gov](https://api.nasa.gov/):

```bash
REACT_APP_NASA_API_KEY=sua_chave_da_nasa
```

Nunca versione uma chave real (`.env.example` mostra só o formato).

## Testes e build

```bash
CI=true npm test -- --watchAll=false
npm run build
```

A suíte cobre domínio, cache/429 do cliente NASA, órbita do radar, cometa do fundo e componentes principais.

## Estado e roadmap honesto

- ✅ No ar: radar 3D com planetas, destaque, filtros, CSV, cache anti-429.
- 🔀 [PR #20](https://github.com/vinimartins/NasaProject/pull/20) aberta (cards minimizáveis, PT/EN e tema claro/escuro) — **ainda não mergeada nem publicada**; a demo acima não tem esses recursos.
- ⏳ Pendente: validação visual completa das interações e do mobile após a republicação.

## Autor

Desenvolvido por **Vinícius Manara Martins** — [GitHub](https://github.com/vinimartins) · [LinkedIn](https://www.linkedin.com/in/vinimanara/) · [CV](https://vinimartins.github.io/cv/)

Dados: NASA/JPL Near-Earth Object Web Service (NeoWs). Projeto de portfólio, sem afiliação com a NASA.
