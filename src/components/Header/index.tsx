import { Container, Content } from "./styles";

export function Header() {
  return (
    <Container>
      <Content>
        <p>React · NASA NeoWs API</p>
        <h1>Near-Earth Asteroids Tracker</h1>
        <span>
          Aproximações dos próximos 7 dias, com radar, favoritos e detalhes
          orbitais em horário de São Paulo.
        </span>
      </Content>
    </Container>
  );
}
