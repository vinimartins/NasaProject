import styled from "styled-components";

export const Wrapper = styled.div`
  position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none;
  background:
    radial-gradient(55rem 38rem at 12% -10%, rgba(124,58,237,.42), transparent 62%),
    radial-gradient(48rem 34rem at 92% 4%, rgba(14,165,233,.34), transparent 60%),
    radial-gradient(42rem 30rem at 72% 88%, rgba(219,39,119,.16), transparent 62%),
    radial-gradient(30rem 22rem at 18% 92%, rgba(45,212,191,.12), transparent 60%),
    linear-gradient(180deg,#060818 0%,#040612 48%,#02030a 100%);
`;
export const Nebula = styled.div`
  position:absolute; inset:-20%;
  background:
    radial-gradient(38% 28% at 28% 24%, rgba(167,139,250,.22), transparent 70%),
    radial-gradient(34% 26% at 74% 30%, rgba(56,189,248,.18), transparent 70%),
    radial-gradient(28% 22% at 58% 78%, rgba(244,114,182,.12), transparent 70%);
  filter: blur(28px);
  animation: nebula-drift 36s ease-in-out infinite alternate;
  @keyframes nebula-drift { from { transform: translate3d(-1.5%,-1%,0) scale(1); } to { transform: translate3d(1.5%,1.5%,0) scale(1.05); } }
  @media (prefers-reduced-motion: reduce) { animation: none; }
`;
export const StarCanvas = styled.canvas`position:absolute; inset:0;`;
export const PointerGlow = styled.div`
  position:absolute; left:0; top:0; width:46rem; height:46rem; border-radius:50%;
  background:
    radial-gradient(circle, rgba(224,242,254,.55) 0%, rgba(125,211,252,.42) 18%, rgba(167,139,250,.28) 42%, transparent 70%);
  mix-blend-mode: screen;
  filter: blur(4px); opacity:0; transition: opacity .45s ease; will-change: transform;
  @media (pointer: coarse), (prefers-reduced-motion: reduce) { display:none; }
`;
