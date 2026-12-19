import styled from "styled-components";

export const Container = styled.header`
  padding: 3.5rem 1rem 1rem;
`;
export const Content = styled.div`
  max-width: 1180px;
  margin: 0 auto;
  p {
    color: var(--accent);
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  h1 {
    font-size: clamp(2.2rem, 6vw, 4.5rem);
    line-height: 1.02;
    margin: 0.75rem 0;
    max-width: 800px;
  }
  span { color: var(--text-body); display: block; max-width: 680px; }
`;
