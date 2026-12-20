import { AsteroidsTable } from "../AsteroidsTable";
import { FeaturedPassage } from "../FeaturedPassage";
import { Container } from "./styles";

export function Dashboard() {
  return (
    <Container>
      <FeaturedPassage />
      <AsteroidsTable></AsteroidsTable>
    </Container>
  );
}
