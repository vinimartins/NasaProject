import { Container, Content } from "./styles";

export function Header() {
  return (
    <Container>
      <Content>
        <p className="eyebrow">Dados ao vivo · NASA NeoWs API</p>
        <h1>Near-Earth Asteroids Tracker</h1>
        <span className="lede">
          Quem passa perto da Terra nos próximos 7 dias — distância em luas,
          tamanho, velocidade e órbita, em horário de São Paulo.
        </span>
        <div className="meta" aria-label="Resumo do projeto">
          <span>React + TypeScript</span>
          <span>Radar semanal interativo</span>
          <span>Detalhes orbitais NASA/JPL</span>
          <a className="demo-link" href={`${process.env.PUBLIC_URL || ""}/demo.html`}>
            Ver demonstração do projeto
          </a>
        </div>
      </Content>
    </Container>
  );
}
