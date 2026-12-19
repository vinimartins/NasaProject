# Near-Earth Asteroids Tracker

Interface em React + TypeScript que integra a NASA NeoWs API e mostra as
aproximações de asteroides à Terra nos próximos 7 dias.

## Funcionalidades

- Radar semanal com a Terra no centro, anel da Lua e pontos clicáveis
- Contagem regressiva da próxima passagem
- Busca, ordenação, filtro por dia, potencialmente perigosos e favoritos
- Gráfico de aproximações por dia
- Detalhes orbitais NASA/JPL, comparação de tamanho e velocidade
- Exportação CSV dos resultados filtrados
- Horários no fuso `America/Sao_Paulo`
- Layout responsivo para desktop e celular

## Rodar localmente

```bash
npm install
npm start
```

Sem configuração, o app usa a chave pública limitada `DEMO_KEY` da NASA.
Para uso contínuo, crie `.env.local`:

```bash
REACT_APP_NASA_API_KEY=sua_chave_da_nasa
```

Nunca versione uma chave real.

## Testes e build

```bash
CI=true npm test -- --watchAll=false
npm run build
```

Developed by Vinícius Manara Martins.
