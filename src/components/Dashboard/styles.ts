import styled from "styled-components";

export const Container = styled.main`
  width: 100%;
  max-width: min(1680px, 100%);
  margin: 0 auto;
  padding: clamp(0.75rem, 2vw, 1.75rem);
  @media (max-width: 560px) { padding: 0.75rem; }
`;
