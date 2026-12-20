import styled from "styled-components";

export const Container = styled.header`
  padding: clamp(1rem, 3vw, 2rem) 0.75rem 0.9rem;
  max-width: 100%;
  overflow: hidden;
`;
export const Content = styled.div`
  max-width: 1180px;
  margin: 0 auto;
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    color: var(--accent);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .eyebrow::before {
    content: "";
    width: 0.55rem;
    height: 0.55rem;
    border-radius: 50%;
    background: var(--green);
    box-shadow: 0 0 0 0.35rem rgba(94, 234, 160, 0.14);
  }
  h1 {
    font-size: clamp(1.7rem, 6vw, 3rem);
    overflow-wrap: break-word;
    font-weight: 700;
    line-height: 0.98;
    margin: 0.55rem 0 0.6rem;
    max-width: 820px;
    background: linear-gradient(92deg, #ffffff 20%, #bfefff 58%, var(--accent-2));
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .lede {
    color: var(--text-body);
    display: block;
    max-width: 700px;
    font-size: clamp(1rem, 2vw, 1.14rem);
    line-height: 1.65;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.55rem;
    margin-top: 0.85rem;
  }
  .meta span,
  .meta a.demo-link {
    border: 1px solid var(--border);
    background: rgba(255, 255, 255, 0.045);
    border-radius: 999px;
    color: var(--text-body);
    font-size: 0.82rem;
    font-weight: 600;
    padding: 0.45rem 0.8rem;
  }
  .meta a.demo-link {
    color: var(--accent);
    text-decoration: none;
  }
  .meta a.demo-link:hover {
    text-decoration: underline;
  }
  @media (max-width: 640px) { .meta span { display: none; } .lede { font-size: 0.98rem; } }
`;
