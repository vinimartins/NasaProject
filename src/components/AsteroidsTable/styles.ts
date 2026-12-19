import styled from "styled-components";

export const Container = styled.section`
  display: grid;
  gap: 1rem;
  padding-bottom: 3rem;
`;
export const Panel = styled.div`
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 1.25rem;
  padding: 1.25rem;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(14px);
`;
export const HeroGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(280px, 1.1fr) minmax(260px, 0.9fr);
  gap: 1rem;
  @media (max-width: 820px) { grid-template-columns: 1fr; }
`;
export const RadarWrap = styled(Panel)`
  text-align: center;
  svg { width: min(100%, 460px); height: auto; }
  circle.point { cursor: pointer; }
`;
export const Stats = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
  margin-top: 1rem;
  div { background: rgba(255,255,255,0.05); border-radius: 0.9rem; padding: 0.9rem; }
  strong { display: block; font-size: 1.45rem; }
  span { color: var(--text-body); font-size: 0.82rem; }
  @media (max-width: 560px) { grid-template-columns: 1fr; }
`;
export const Controls = styled(Panel)`
  display: grid;
  grid-template-columns: 2fr 1fr auto auto auto;
  gap: 0.75rem;
  align-items: end;
  label { color: var(--text-body); display: grid; gap: 0.4rem; font-size: 0.85rem; }
  input, select {
    min-height: 44px;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: #0a1230;
    color: var(--text-title);
    padding: 0 0.85rem;
  }
  @media (max-width: 900px) { grid-template-columns: 1fr 1fr; }
  @media (max-width: 520px) { grid-template-columns: 1fr; }
`;
export const Button = styled.button<{ active?: boolean }>`
  min-height: 44px;
  border: 1px solid ${({ active }) => (active ? "var(--accent)" : "var(--border)")};
  border-radius: 999px;
  background: ${({ active }) => (active ? "rgba(110,231,255,0.16)" : "rgba(255,255,255,0.05)")};
  color: var(--text-title);
  padding: 0.55rem 1rem;
  &:hover { border-color: var(--accent); }
`;
export const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  margin-top: 1rem;
`;
export const DayChart = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  align-items: end;
  gap: 0.5rem;
  min-height: 120px;
  margin-top: 1rem;
  div { text-align: center; color: var(--text-body); font-size: 0.75rem; }
  i {
    display: block;
    margin: 0 auto 0.45rem;
    width: 70%;
    min-height: 6px;
    border-radius: 999px 999px 0.25rem 0.25rem;
    background: linear-gradient(180deg, var(--accent), var(--accent-2));
  }
`;
export const Cards = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 1rem;
`;
export const Card = styled.article<{ danger: boolean }>`
  background: var(--panel);
  border: 1px solid ${({ danger }) => (danger ? "rgba(255,107,129,0.55)" : "var(--border)")};
  border-radius: 1.1rem;
  padding: 1rem;
  h3 { font-size: 1.05rem; margin: 0.35rem 0; overflow-wrap: anywhere; }
  p { color: var(--text-body); font-size: 0.9rem; line-height: 1.55; }
`;
export const CardTop = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: start;
`;
export const Badge = styled.span<{ danger: boolean }>`
  border-radius: 999px;
  padding: 0.25rem 0.6rem;
  font-size: 0.72rem;
  font-weight: 700;
  color: ${({ danger }) => (danger ? "#ffd7dd" : "#bbf7d0")};
  background: ${({ danger }) => (danger ? "rgba(255,107,129,0.18)" : "rgba(74,222,128,0.14)")};
`;
export const Detail = styled(Panel)`
  h2 { margin-bottom: 0.75rem; }
  p { color: var(--text-body); line-height: 1.65; }
  a { color: var(--accent); }
`;
export const Message = styled(Panel)`
  text-align: center;
  p { color: var(--text-body); margin-bottom: 1rem; }
`;
