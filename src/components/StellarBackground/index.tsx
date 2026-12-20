import { useEffect, useRef } from "react";
import { cometSpeed, createComet, stepComet } from "./comet";
import { isOverCardOrControl } from "./pointerSurface";
import { Nebula, PointerGlow, StarCanvas, Wrapper } from "./styles";

type Star = { x: number; y: number; r: number; depth: number; phase: number; hue: number };

export function StellarBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    let width = 0, height = 0, raf = 0;
    let stars: Star[] = [];
    // intensity: 1 no fundo livre, 0 sobre cards/painéis/controles.
    const pointer = { x: 0.5, y: 0.35, tx: 0.5, ty: 0.35, intensity: 0, targetIntensity: 0 };
    // Cometa: cabeça persegue o mouse com atraso e cauda de partículas.
    // Só nasce/atua no fundo livre; sobre cards congela e a cauda apaga.
    let comet = createComet(window.innerWidth * 0.5, window.innerHeight * 0.35);
    let lastTime = 0;
    let nebula: CanvasGradient | null = null;
    let lastFrame = 0;

    const resize = () => {
      const dpr = 1; // fundo decorativo: DPR 1 basta e corta ~2x pixels
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = width * dpr; canvas.height = height * dpr;
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(260, Math.floor((width * height) / 8000));
      nebula = null;
      stars = Array.from({ length: count }, (_, i) => ({
        x: ((i * 2654435761) % 10000) / 10000,
        y: ((i * 2246822519) % 10000) / 10000,
        r: 0.5 + ((i * 97) % 100) / 70,
        depth: 0.25 + ((i * 57) % 100) / 130,
        phase: (i % 628) / 100,
        hue: i % 11 === 0 ? 265 : i % 4 === 0 ? 195 : i % 3 === 0 ? 210 : 225,
      }));
    };

    const draw = (time: number) => {
      if (!reduced) raf = requestAnimationFrame(draw);
      if (document.hidden || time - lastFrame < 33) return; // ~30fps, aba oculta nao desenha
      lastFrame = time;
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;
      pointer.intensity += (pointer.targetIntensity - pointer.intensity) * 0.12;
      if (pointer.intensity < 0.01) pointer.intensity = pointer.targetIntensity === 0 ? 0 : pointer.intensity;
      const active = finePointer && !reduced && pointer.intensity > 0.01;
      ctx.clearRect(0, 0, width, height);
      if (!nebula) {
        nebula = ctx.createRadialGradient(width * 0.22, height * 0.12, 0, width * 0.22, height * 0.12, width * 0.75);
        nebula.addColorStop(0, "rgba(37,99,235,.20)");
        nebula.addColorStop(0.45, "rgba(14,116,233,.08)");
        nebula.addColorStop(1, "rgba(2,6,23,0)");
      }
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, width, height);
      const ox = (pointer.x - 0.5) * pointer.intensity, oy = (pointer.y - 0.5) * pointer.intensity;
      const px = pointer.x * width, py = pointer.y * height;
      for (const s of stars) {
        const twinkle = reduced ? 0.75 : 0.55 + 0.45 * Math.sin(time / 900 + s.phase);
        const x = s.x * width - ox * 64 * s.depth;
        const y = s.y * height - oy * 64 * s.depth;
        // Sobre cards (active=false) pula distância/hover: sem custo por estrela.
        const near = active ? Math.max(0, 1 - Math.hypot(x - px, y - py) / 300) * pointer.intensity : 0;
        ctx.beginPath();
        ctx.arc(x, y, s.r * (1 + near * 1.6), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${s.hue}, 95%, ${88 + near * 10}%, ${Math.min(1, 0.35 + twinkle * 0.6 + near * 0.5)})`;
        ctx.shadowBlur = 0;
        ctx.shadowColor = `hsla(${s.hue}, 95%, 75%, .8)`;
        ctx.fill();
        if (s.r > 1.55) {
          const arm = s.r * (5 + near * 5) * twinkle;
          ctx.strokeStyle = `hsla(${s.hue}, 95%, 85%, ${0.28 + near * 0.4})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
          ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm);
          ctx.stroke();
        }
      }
      ctx.shadowBlur = 0;
      if (finePointer && !reduced) {
        const dt = lastTime ? time - lastTime : 16.7;
        lastTime = time;
        // Alvo é o mouse cru (tx/ty); sobre cards active=false congela.
        stepComet(comet, { x: pointer.tx * width, y: pointer.ty * height }, active, dt);
        if (pointer.intensity > 0.01 || comet.particles.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (const p of comet.particles) {
            const fade = 1 - p.life / p.maxLife;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * fade + 0.3, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${p.hue}, 95%, 82%, ${0.5 * fade * Math.max(pointer.intensity, fade)})`;
            ctx.shadowBlur = 0;
            ctx.shadowColor = `hsla(${p.hue}, 95%, 72%, .9)`;
            ctx.fill();
          }
          if (pointer.intensity > 0.01) {
            const speed = cometSpeed(comet);
            const headR = 3.2 + Math.min(3, speed * 0.12);
            const halo = ctx.createRadialGradient(comet.x, comet.y, 0, comet.x, comet.y, headR * 7);
            halo.addColorStop(0, `rgba(224,242,254,${0.95 * pointer.intensity})`);
            halo.addColorStop(0.25, `rgba(125,211,252,${0.55 * pointer.intensity})`);
            halo.addColorStop(1, "rgba(56,189,248,0)");
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(comet.x, comet.y, headR * 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(comet.x, comet.y, headR, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,255,255,${pointer.intensity})`;
            ctx.shadowBlur = 12;
            ctx.shadowColor = "rgba(125,211,252,.95)";
            ctx.fill();
          }
          ctx.restore();
          ctx.shadowBlur = 0;
        }
      }
      if (glowRef.current) {
        glowRef.current.style.transform = `translate(${comet.x}px, ${comet.y}px) translate(-50%,-50%)`;
        glowRef.current.style.opacity = finePointer && !reduced ? String(pointer.intensity) : "0";
      }
    };

    const onPointer = (e: PointerEvent) => {
      // Hover sobre card/painel/controle: congela o alvo e atenua até sumir.
      if (isOverCardOrControl(e.target)) {
        pointer.targetIntensity = 0;
        return;
      }
      pointer.targetIntensity = 1;
      pointer.tx = e.clientX / Math.max(width, 1);
      pointer.ty = e.clientY / Math.max(height, 1);
    };
    const onLeave = () => { pointer.targetIntensity = 0; };

    resize();
    draw(0);
    window.addEventListener("resize", resize);
    if (finePointer && !reduced) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <Wrapper aria-hidden="true" className="stellar-bg">
      <Nebula />
      <StarCanvas ref={canvasRef} />
      <PointerGlow ref={glowRef} />
    </Wrapper>
  );
}
