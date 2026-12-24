import { useEffect, useRef, useState } from "react";
import { Approach, LUNAR_DISTANCE_KM, RadarPoint, formatDateTime, watchWindow } from "../../domain/asteroids";
import { Flyby, flybyFor, flybyPosition, hashSeed } from "./orbit";
import {
  ASTEROID_SELECTED_SCALE, EARTH_DIAMETER_KM, PLANETS, SUN_DIAMETER_KM, asteroidRadius3d,
  bodyRadius3d, planetAngle, planetName, planetOrbitRadius, Planet,
} from "../../domain/planets";
import { usePrefs } from "../../preferences";
import { CAMERA_MAX_DISTANCE, CAMERA_MIN_DISTANCE, HIGHLIGHT_LABEL_SCALE, HIGHLIGHT_RING_RADIUS, clampCameraDistance, highlightLabelLift, labelCanvasSize, labelScaleForOrbit, shouldZoomOnWheel } from "./camera";

/**
 * Radar 3D/4D heliocêntrico com Three.js puro lazy: Sol no centro,
 * planetas (incl. a Terra procedural) orbitando o Sol e asteroides
 * junto à Terra na passagem, em trajetória aberta esquemática — o
 * feed NeoWs não traz elementos orbitais (ver orbit.ts).
 * Performance mobile: pixelRatio limitado, geometrias/materiais
 * compartilhados e poucas dezenas de objetos.
 */
export interface WatchRequest {
  item: Approach;
  nonce: number;
}

export function Radar3D({
  points,
  windowStartMs,
  showPlanets,
  showOrbits,
  selectedId,
  onSelect,
  onSelectPlanet,
  onFallback,
  watch,
}: {
  points: RadarPoint[];
  /** Início fixo da janela simulada (sem filtro): filtrar não muda o relógio. */
  windowStartMs: number;
  /** Filtro global mostrar/ocultar planetas (estado no AsteroidsTable). */
  showPlanets: boolean;
  /** Filtro global mostrar/ocultar órbitas, independente do de planetas. */
  showOrbits: boolean;
  selectedId?: string;
  onSelect: (item: Approach) => void;
  onSelectPlanet?: (planet: Planet) => void;
  onFallback: () => void;
  watch?: WatchRequest | null;
}) {
  const { t, lang, theme } = usePrefs();
  const hostRef = useRef<HTMLDivElement>(null);
  const buildRef = useRef<(() => void) | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);
  const zoomRef = useRef<((factor: number) => void) | null>(null);
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [playing, setPlaying] = useState(!reduced);
  const [day, setDay] = useState(0); // 0–7 dias da janela
  const stateRef = useRef({ points, selectedId, onSelect, onSelectPlanet, playing, day, showPlanets, showOrbits, windowStartMs, speed });
  stateRef.current = { points, selectedId, onSelect, onSelectPlanet, playing, day, showPlanets, showOrbits, windowStartMs, speed };
  const simDate = new Date(windowStartMs + day * 86400000);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      try {
        const THREE = await import("three");
        const { OrbitControls } = await import(
          "three/examples/jsm/controls/OrbitControls.js"
        );
        const host = hostRef.current;
        if (!host || disposed) return;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 560 ? 1 : 1.25));
        host.appendChild(renderer.domElement);
        if (!disposed) setReady(true);
        renderer.domElement.style.touchAction = "pan-y";
        renderer.domElement.setAttribute("aria-label", t("radar3dAria"));

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
        camera.position.set(0, 6.8, 9.4);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.minDistance = CAMERA_MIN_DISTANCE;
        controls.maxDistance = CAMERA_MAX_DISTANCE;
        // Roda sem Ctrl rola a página; só Ctrl/Cmd + roda dá zoom.
        // Captura antes do OrbitControls para barrar o zoom comum.
        renderer.domElement.addEventListener("wheel", (event) => {
          if (!shouldZoomOnWheel(event)) event.stopPropagation();
          else event.preventDefault();
        }, { capture: true, passive: false });
        controls.autoRotate = !reduced;
        controls.autoRotateSpeed = 0.35;
        renderer.domElement.addEventListener("pointerdown", () => (controls.autoRotate = false), { once: true });

        scene.add(new THREE.AmbientLight(0x8899ff, 0.9));
        const sun = new THREE.DirectionalLight(0xfff2dd, 2.6);
        sun.position.set(6, 3, 4);
        scene.add(sun);

        // --- Terra procedural: textura desenhada em canvas (oceanos,
        // continentes, calotas) + nuvens + atmosfera. Sem imagem externa.
        const makeEarthTexture = () => {
          const c = document.createElement("canvas");
          c.width = 512; c.height = 256;
          const g = c.getContext("2d")!;
          const ocean = g.createLinearGradient(0, 0, 0, 256);
          ocean.addColorStop(0, "#1d4ed8");
          ocean.addColorStop(0.5, "#0369a1");
          ocean.addColorStop(1, "#1e3a8a");
          g.fillStyle = ocean;
          g.fillRect(0, 0, 512, 256);
          let seed = 42;
          const rand = () => {
            seed = (seed * 1664525 + 1013904223) % 4294967296;
            return seed / 4294967296;
          };
          // Continentes: aglomerados de elipses verdes/ocre com borda suave.
          for (let continent = 0; continent < 9; continent++) {
            const cx = rand() * 512;
            const cy = 45 + rand() * 165;
            for (let i = 0; i < 46; i++) {
              const x = cx + (rand() - 0.5) * 115;
              const y = cy + (rand() - 0.5) * 65;
              const r = 6 + rand() * 21;
              const grad = g.createRadialGradient(x, y, 0, x, y, r);
              const tone = rand();
              grad.addColorStop(0, tone < 0.55 ? "rgba(34,139,74,.95)" : tone < 0.8 ? "rgba(120,150,60,.9)" : "rgba(180,150,90,.9)");
              grad.addColorStop(1, "rgba(34,139,74,0)");
              g.fillStyle = grad;
              g.beginPath();
              g.ellipse(x, y, r * 1.5, r, rand() * 3, 0, Math.PI * 2);
              g.fill();
            }
          }
          // Calotas polares.
          const cap = (y: number, flip: boolean) => {
            const grad = g.createLinearGradient(0, y, 0, y + (flip ? -28 : 28));
            grad.addColorStop(0, "rgba(255,255,255,.98)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            g.fillStyle = grad;
            g.fillRect(0, flip ? y - 28 : y, 512, 28);
          };
          cap(0, false);
          cap(256, true);
          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        };
        const makeCloudTexture = () => {
          const c = document.createElement("canvas");
          c.width = 512; c.height = 256;
          const g = c.getContext("2d")!;
          let seed = 7;
          const rand = () => {
            seed = (seed * 1664525 + 1013904223) % 4294967296;
            return seed / 4294967296;
          };
          for (let i = 0; i < 260; i++) {
            const x = rand() * 512;
            const y = 20 + rand() * 215;
            const r = 8 + rand() * 27;
            const grad = g.createRadialGradient(x, y, 0, x, y, r);
            grad.addColorStop(0, `rgba(255,255,255,${0.16 + rand() * 0.3})`);
            grad.addColorStop(1, "rgba(255,255,255,0)");
            g.fillStyle = grad;
            g.beginPath();
            g.ellipse(x, y, r * 2.1, r * 0.55, (rand() - 0.5) * 0.5, 0, Math.PI * 2);
            g.fill();
          }
          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        };

        const earthRadius = bodyRadius3d(EARTH_DIAMETER_KM);
        const earthGroup = new THREE.Group();
        const earth = new THREE.Mesh(
          new THREE.SphereGeometry(earthRadius, 32, 32),
          new THREE.MeshStandardMaterial({ map: makeEarthTexture(), roughness: 0.75, metalness: 0.05 })
        );
        earthGroup.add(earth);
        const clouds = new THREE.Mesh(
          new THREE.SphereGeometry(earthRadius * 1.03, 24, 24),
          new THREE.MeshStandardMaterial({ map: makeCloudTexture(), transparent: true, depthWrite: false, roughness: 1 })
        );
        earthGroup.add(clouds);
        const atmosphere = new THREE.Mesh(
          new THREE.SphereGeometry(earthRadius * 1.16, 24, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.15, side: THREE.BackSide })
        );
        earthGroup.add(atmosphere);
        scene.add(earthGroup);

        // Estrelas de fundo da cena.
        {
          const count = 350;
          const pos = new Float32Array(count * 3);
          for (let i = 0; i < count; i++) {
            const r = 18 + hashSeed("star" + i) * 22;
            const theta = hashSeed("st" + i) * Math.PI * 2;
            const phi = Math.acos(2 * hashSeed("sp" + i) - 1);
            pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            pos[i * 3 + 1] = r * Math.cos(phi);
            pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
          scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfdbfe, size: 0.055, transparent: true, opacity: 0.85 })));
        }

        // --- Heliocêntrico: Sol no centro, os 8 planetas orbitando o
        // Sol (escala log da distância real, posição angular aproximada).
        // Interruptor esconde os outros planetas; Sol e Terra ficam.
        const planetsGroup = new THREE.Group();
        scene.add(planetsGroup);
        const makeLabel = (text: string) => {
          const measure = document.createElement("canvas").getContext("2d")!;
          measure.font = "800 50px system-ui, sans-serif";
          const size = labelCanvasSize(measure.measureText(text).width);
          const c = document.createElement("canvas");
          c.width = size.width; c.height = size.height;
          const g = c.getContext("2d")!;
          g.font = "800 50px system-ui, sans-serif";
          const w = size.width - 8;
          const x = 4;
          g.beginPath();
          g.roundRect(x, 6, w, 68, 34);
          g.fillStyle = theme === "light" ? "rgba(255,255,255,.97)" : "rgba(6,10,30,.95)";
          g.fill();
          g.strokeStyle = theme === "light" ? "rgba(30,64,175,.85)" : "rgba(148,184,255,.9)";
          g.lineWidth = 3;
          g.stroke();
          g.textAlign = "center"; g.textBaseline = "middle";
          g.fillStyle = theme === "light" ? "#0b1533" : "#ffffff";
          g.fillText(text, size.width / 2, 42);
          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
          sprite.center.set(0.5, 0);
          sprite.userData.aspect = size.aspect;
          sprite.renderOrder = 10;
          return sprite;
        };
        const sunMesh = new THREE.Mesh(
          new THREE.SphereGeometry(bodyRadius3d(SUN_DIAMETER_KM), 28, 28),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
        );
        scene.add(sunMesh);
        const sunLabel = makeLabel(t("sun"));
        sunLabel.scale.set(0.95, 0.95 / sunLabel.userData.aspect, 1);
        sunLabel.position.set(0, bodyRadius3d(SUN_DIAMETER_KM) + 0.1, 0);
        scene.add(sunLabel);
        type PlanetBody = {
          object: InstanceType<typeof THREE.Object3D>;
          label: InstanceType<typeof THREE.Sprite>;
          orbitLine: InstanceType<typeof THREE.Line>;
          ring?: InstanceType<typeof THREE.Mesh>;
          radius: number; angle: number; periodDays: number;
          labelLift: number; isEarth: boolean;
          hit: InstanceType<typeof THREE.Mesh>;
        };
        const planetBodies: PlanetBody[] = [];
        PLANETS.forEach((pl, index) => {
          const radius = planetOrbitRadius(pl.au) / 46;
          const pts: InstanceType<typeof THREE.Vector3>[] = [];
          for (let i = 0; i <= 72; i++) {
            const a = (i / 72) * Math.PI * 2;
            pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
          }
          const orbitLine = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({
              color: pl.name === "Terra" ? (theme === "light" ? 0x0284c7 : 0x38bdf8) : (theme === "light" ? 0x3b4a7a : 0x8fb0e8),
              transparent: true,
              opacity: pl.name === "Terra" ? 0.85 : theme === "light" ? 0.62 : 0.5,
            })
          );
          planetsGroup.add(orbitLine);
          const isEarth = pl.name === "Terra";
          const size = bodyRadius3d(pl.diameterKm);
          const mesh = isEarth ? earth : new THREE.Mesh(
            new THREE.SphereGeometry(size, 20, 20),
            new THREE.MeshStandardMaterial({ color: new THREE.Color(pl.color), roughness: 0.65 })
          );
          if (!isEarth) planetsGroup.add(mesh);
          let ring: InstanceType<typeof THREE.Mesh> | undefined;
          if (pl.name === "Saturno") {
            ring = new THREE.Mesh(
              new THREE.RingGeometry(size * 1.45, size * 2.25, 40),
              new THREE.MeshBasicMaterial({ color: 0xe6d3a3, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
            );
            ring.rotation.x = Math.PI / 2.4;
            planetsGroup.add(ring);
          }
          const label = makeLabel(planetName(pl, lang));
          // Mesmo tamanho legível para todos, ancorado logo acima do
          // corpo (center 0.5,0); o escalonamento por índice só evita
          // colisão entre vizinhos, sem deslocar do planeta.
          const labelScale = labelScaleForOrbit(radius);
          label.scale.set(labelScale, labelScale / label.userData.aspect, 1);
          planetsGroup.add(label);
          // Alvo de clique invisível maior que o corpo: clicar no
          // planeta abre o painel com imagem realista.
          const hit = new THREE.Mesh(
            new THREE.SphereGeometry(Math.max(size * 2.2, 0.22), 10, 10),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
          );
          hit.userData.planet = pl;
          planetsGroup.add(hit);
          planetBodies.push({ object: isEarth ? earthGroup : mesh, label, orbitLine, ring, radius, angle: planetAngle(pl, Date.now()), periodDays: pl.periodDays, labelLift: size + 0.16 + (index % 4) * 0.24, isEarth, hit });
        });

        // --- Asteroides rochosos: poucas geometrias irregulares
        // compartilhadas (icosaedro com vértices deslocados, flat shading).
        const rockGeometries = Array.from({ length: 6 }, (_, variant) => {
          const geo = new THREE.IcosahedronGeometry(1, 1);
          const position = geo.attributes.position;
          const v = new THREE.Vector3();
          for (let i = 0; i < position.count; i++) {
            v.fromBufferAttribute(position, i);
            const key = `${variant}:${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
            const bump = 0.72 + hashSeed(key) * 0.55;
            v.multiplyScalar(bump);
            position.setXYZ(i, v.x, v.y * 0.82, v.z);
          }
          geo.computeVertexNormals();
          return geo;
        });
        const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x9a8a7a, roughness: 0.95, flatShading: true });
        const hazardMaterial = new THREE.MeshStandardMaterial({ color: 0x9c6b5a, roughness: 0.95, flatShading: true, emissive: 0x2a0a0e, emissiveIntensity: 0.35 });
        const orbitMaterial = new THREE.LineBasicMaterial({ color: theme === "light" ? 0x0369a1 : 0x7dd3fc, transparent: true, opacity: theme === "light" ? 0.75 : 0.55 });
        const hazardOrbitMaterial = new THREE.LineBasicMaterial({ color: 0xfb7185, transparent: true, opacity: theme === "light" ? 0.8 : 0.6 });

        const hitGeometry = new THREE.SphereGeometry(0.085, 10, 10);
        const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
        type Body = {
          mesh: InstanceType<typeof THREE.Mesh>;
          hit: InstanceType<typeof THREE.Mesh>;
          trajectory: InstanceType<typeof THREE.Line>;
          flyby: Flyby;
          approachMs: number;
          spin: number;
          baseScale: number;
        };
        const group = new THREE.Group();
        scene.add(group);
        let bodies: Body[] = [];
        const pickables: InstanceType<typeof THREE.Mesh>[] = [];
        let builtKey = "";
        const buildPoints = () => {
          pickables.length = 0;
          bodies = [];
          while (group.children.length) {
            const child = group.children.pop() as InstanceType<typeof THREE.Mesh>;
            group.remove(child);
            if ((child as any).geometry && (child as any).geometry !== hitGeometry && !rockGeometries.includes((child as any).geometry)) {
              (child as any).geometry.dispose();
            }
          }
          stateRef.current.points.forEach(({ item }) => {
            const flyby = flybyFor(item.id, item.distanceKm / LUNAR_DISTANCE_KM);
            // Trajetória aberta esquemática (segmento, nunca órbita
            // fechada): posições recalculadas a cada frame junto à Terra.
            const trajectory = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(), new THREE.Vector3(),
              ]),
              item.hazardous ? hazardOrbitMaterial : orbitMaterial
            );
            // Só o selecionado desenha trajetória: dezenas de linhas
            // junto à Terra cobriam os planetas internos.
            trajectory.visible = stateRef.current.selectedId === item.id;
            group.add(trajectory);
            const diameterKm = (item.diameterMinKm + item.diameterMaxKm) / 2;
            const baseScale = asteroidRadius3d(diameterKm);
            const mesh = new THREE.Mesh(
              rockGeometries[Math.floor(hashSeed(item.id + ":rock") * rockGeometries.length)],
              item.hazardous ? hazardMaterial : rockMaterial
            );
            const selected = stateRef.current.selectedId === item.id;
            mesh.scale.setScalar(baseScale * (selected ? ASTEROID_SELECTED_SCALE : 1));
            mesh.rotation.set(hashSeed(item.id) * 3, hashSeed(item.id + "y") * 3, 0);
            mesh.userData.item = item;
            group.add(mesh);
            // Alvo de clique invisível: a rocha é pequena na escala
            // honesta, o toque não precisa ser.
            const hit = new THREE.Mesh(hitGeometry, hitMaterial);
            hit.userData.item = item;
            group.add(hit);
            pickables.push(hit);
            bodies.push({ mesh, hit, trajectory, flyby, approachMs: item.approachAt.getTime(), spin: 0.2 + hashSeed(item.id + ":spin") * 0.8, baseScale });
          });
        };
        buildPoints();
        builtKey = stateRef.current.points.map((p) => p.item.id).join("|") + "#" + (stateRef.current.selectedId || "");
        buildRef.current = () => {
          const key = stateRef.current.points.map((p) => p.item.id).join("|") + "#" + (stateRef.current.selectedId || "");
          if (key !== builtKey) {
            builtKey = key;
            buildPoints();
          }
        };

        const raycaster = new THREE.Raycaster();
        let downAt = 0;
        renderer.domElement.addEventListener("pointerdown", () => (downAt = Date.now()));
        renderer.domElement.addEventListener("pointerup", (event) => {
          if (Date.now() - downAt > 260) return;
          const rect = renderer.domElement.getBoundingClientRect();
          const pointer = new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
          );
          raycaster.setFromCamera(pointer, camera);
          const planetHits = planetBodies.filter((b) => b.hit.visible).map((b) => b.hit);
          const hit = raycaster.intersectObjects([...planetHits, ...pickables])[0];
          if (hit?.object.userData.planet) stateRef.current.onSelectPlanet?.(hit.object.userData.planet);
          else if (hit) stateRef.current.onSelect(hit.object.userData.item);
        });

        let framed = false;
        const resize = () => {
          // Oculto (troca de vista): não encolhe o canvas; ao voltar,
          // o ResizeObserver refaz com a largura real.
          if (!host!.clientWidth) return;
          const width = Math.max(240, host!.clientWidth);
          const height = Math.round(Math.min(760, Math.max(300, width * (width < 560 ? 0.92 : 0.62))));
          renderer.setSize(width, height, false);
          renderer.domElement.style.width = "100%";
          renderer.domElement.style.maxWidth = "100%";
          renderer.domElement.style.height = "auto";
          renderer.domElement.style.display = "block";
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          if (!framed) {
            // Enquadra o sistema inteiro: nada de metade vazia.
            framed = true;
            const dist = camera.aspect < 0.9 ? 14.5 : camera.aspect < 1.3 ? 12 : 10.2;
            camera.position.set(0, dist * 0.55, dist * 0.84);
            controls.target.set(0, 0, 0);
            controls.update();
            zoomRef.current = (factor: number) => {
              const offset = camera.position.clone().sub(controls.target);
              offset.setLength(clampCameraDistance(offset.length() * factor));
              camera.position.copy(controls.target).add(offset);
              controls.update();
            };
            resetViewRef.current = () => {
              camera.position.set(0, dist * 0.55, dist * 0.84);
              controls.target.set(0, 0, 0);
              controls.update();
            };
          }
        };
        resize();
        const observer = new ResizeObserver(resize);
        observer.observe(host);

        // Destaque do selecionado/assistido: anel pulsante + nome,
        // para o "Assistir" nao ser so o tempo andando.
        const highlight = new THREE.Mesh(
          new THREE.TorusGeometry(HIGHLIGHT_RING_RADIUS, 0.02, 10, 48),
          new THREE.MeshBasicMaterial({ color: 0x6ee7ff, transparent: true, opacity: 0.95, depthTest: false })
        );
        highlight.renderOrder = 11;
        highlight.visible = false;
        scene.add(highlight);
        let highlightLabel: InstanceType<typeof THREE.Sprite> | null = null;
        let highlightFor = "";
        let frame = 0;
        let last = performance.now();
        let lastUiSync = 0;
        let onScreen = true;
        const io = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
        io.observe(host);
        let simDay = stateRef.current.day;
        const animate = () => {
          frame = requestAnimationFrame(animate);
          const now = performance.now();
          const dt = Math.min(now - last, 100);
          last = now;
          const selectedBody = bodies.find((b) => b.mesh.userData.item.id === stateRef.current.selectedId);
          highlight.visible = Boolean(selectedBody);
          if (selectedBody) {
            highlight.position.copy(selectedBody.mesh.position);
            highlight.lookAt(camera.position);
            const pulse = reduced ? 1 : 1 + Math.sin(now / 220) * 0.18;
            highlight.scale.setScalar(pulse);
            if (highlightFor !== selectedBody.mesh.userData.item.id) {
              highlightFor = selectedBody.mesh.userData.item.id;
              if (highlightLabel) { scene.remove(highlightLabel); (highlightLabel.material as any).map?.dispose?.(); (highlightLabel.material as any).dispose?.(); }
              highlightLabel = makeLabel(selectedBody.mesh.userData.item.name);
              highlightLabel.scale.set(Math.max(HIGHLIGHT_LABEL_SCALE, HIGHLIGHT_LABEL_SCALE * highlightLabel.userData.aspect / 4), Math.max(HIGHLIGHT_LABEL_SCALE, HIGHLIGHT_LABEL_SCALE * highlightLabel.userData.aspect / 4) / highlightLabel.userData.aspect, 1);
              scene.add(highlightLabel);
            }
            if (highlightLabel) {
              highlightLabel.visible = true;
              const lift = highlightLabelLift(
                { x: selectedBody.mesh.position.x, z: selectedBody.mesh.position.z },
                planetBodies.filter((b) => b.label.visible).map((b) => ({ x: b.label.position.x, z: b.label.position.z, lift: b.labelLift }))
              );
              highlightLabel.position.set(selectedBody.mesh.position.x, selectedBody.mesh.position.y + lift, selectedBody.mesh.position.z);
            }
          } else if (highlightLabel) highlightLabel.visible = false;
          if (!onScreen || document.hidden) return; // fora da tela: nem calcula nem renderiza
          if (!reduced) {
            earth.rotation.y += 0.0016;
            clouds.rotation.y += 0.0021;
          }
          // 4D: play avança a semana em ~42s e volta ao início.
          if (stateRef.current.playing && !reduced) {
            simDay = (simDay + (dt / 12000) * stateRef.current.speed) % 7; // semana em ~84s a 1x
            // UI (slider/data) sincroniza 4x/s, nao a cada frame.
            if (now - lastUiSync > 250) { lastUiSync = now; setDay(simDay); }
          } else {
            simDay = stateRef.current.day;
          }
          const startMs = stateRef.current.windowStartMs;
          const simMs = startMs + simDay * 86400000;
          // Planetas orbitam o Sol; Terra idem. Interruptor esconde só
          // os outros planetas (Sol e Terra sempre visíveis).
          let earthPos = { x: 0, y: 0, z: 0 };
          for (const body of planetBodies) {
            const visible = body.isEarth || stateRef.current.showPlanets;
            body.object.visible = visible;
            body.hit.visible = visible;
            body.label.visible = visible;
            body.orbitLine.visible = stateRef.current.showOrbits; // independência total: órbita mesmo com planeta oculto
            if (body.ring) body.ring.visible = visible;
            const a = body.angle + (simDay / body.periodDays) * Math.PI * 2;
            const x = Math.cos(a) * body.radius;
            const z = Math.sin(a) * body.radius;
            body.object.position.set(x, 0, z);
            body.hit.position.set(x, 0, z);
            body.label.position.set(x, body.labelLift, z);
            if (body.ring) body.ring.position.set(x, 0, z);
            if (body.isEarth) earthPos = { x, y: 0, z };
            if (!reduced && !body.isEarth) body.object.rotation.y += 0.004;
          }
          // Asteroides junto à Terra na passagem (flyby esquemático).
          for (const body of bodies) {
            const dtDays = (simMs - body.approachMs) / 86400000;
            const p = flybyPosition(body.flyby, dtDays);
            body.mesh.position.set(earthPos.x + p.x, p.y, earthPos.z + p.z);
            body.hit.position.copy(body.mesh.position);
            const before = flybyPosition(body.flyby, dtDays - 0.9);
            const after = flybyPosition(body.flyby, dtDays + 0.9);
            const positions = body.trajectory.geometry.attributes.position;
            positions.setXYZ(0, earthPos.x + before.x, before.y, earthPos.z + before.z);
            positions.setXYZ(1, earthPos.x + after.x, after.y, earthPos.z + after.z);
            positions.needsUpdate = true;
            if (!reduced) {
              body.mesh.rotation.y += 0.003 * body.spin;
              body.mesh.rotation.x += 0.0012 * body.spin;
            }
          }
          controls.update();
          renderer.render(scene, camera);
        };
        animate();

        cleanup = () => {
          cancelAnimationFrame(frame);
          buildRef.current = null;
          resetViewRef.current = null;
          zoomRef.current = null;
          observer.disconnect();
          io.disconnect();
          controls.dispose();
          scene.traverse((obj: any) => {
            obj.geometry?.dispose?.();
            const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
            mats.forEach((m: any) => { m.map?.dispose?.(); m.dispose?.(); });
          });
          renderer.dispose();
          host.removeChild(renderer.domElement);
        };
      } catch {
        if (!disposed) setFailed(true);
      }
    })();
    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, theme]);

  useEffect(() => { buildRef.current?.(); }, [points, selectedId]);
  useEffect(() => {
    if (ready || failed) return;
    const timer = window.setTimeout(() => setFailed(true), 9000);
    return () => window.clearTimeout(timer);
  }, [ready, failed]);

  // "Assistir à aproximação": anima o tempo simulado de −12h a +12h da
  // passagem (só estado local, sem fetch). Reduced motion: salta direto
  // ao instante da passagem.
  useEffect(() => {
    if (!watch) return;
    const startMs = Math.min(stateRef.current.windowStartMs, watch.item.approachAt.getTime());
    const win = watchWindow(watch.item, startMs);
    setPlaying(false);
    if (reduced || win.endDay <= win.startDay) {
      setDay(win.approachDay);
      return;
    }
    setDay(win.startDay);
    const startedAt = performance.now();
    const DURATION_MS = 4800;
    const timer = window.setInterval(() => {
      const fraction = Math.min(1, (performance.now() - startedAt) / DURATION_MS);
      setDay(win.startDay + fraction * (win.endDay - win.startDay));
      if (fraction >= 1) window.clearInterval(timer);
    }, 50);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch]);

  if (failed) {
    return (
      <div>
        <p>{t("no3d")}</p>
        <button type="button" onClick={onFallback}>{t("use2d")}</button>
      </div>
    );
  }
  return (
    <div style={{ width: "100%", minWidth: 0 }}>
      <div
        ref={hostRef}
        style={{ width: "100%", minWidth: 0, overflow: "hidden", cursor: "grab", touchAction: "pan-y", borderRadius: 16, aspectRatio: ready ? undefined : "16 / 10", display: "grid", placeItems: "center" }}
      >
        {!ready && <p role="status" style={{ color: "var(--text-muted)", fontSize: 14 }}>{t("loadingScene")}</p>}
      </div>
      <div
        data-pointer-surface="time-controls"
        style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", marginTop: 8, flexWrap: "wrap", background: "var(--panel-soft)", border: "1px solid var(--border)", borderRadius: 14 }}
      >
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? t("pauseWeek") : t("playWeek")}
          style={{
            border: "1px solid var(--border-strong)", background: "var(--button-active-bg)",
            color: "var(--text-title)", borderRadius: 999, padding: "5px 14px", cursor: "pointer", fontSize: 13, fontWeight: 700,
          }}
        >
          {playing ? t("pause") : t("play")}
        </button>
        <button
          type="button"
          onClick={() => resetViewRef.current?.()}
          style={{
            border: "1px solid var(--border-strong)", background: "transparent",
            color: "var(--text-title)", borderRadius: 999, padding: "5px 14px", cursor: "pointer", fontSize: 13, fontWeight: 700, minHeight: 44,
          }}
        >
          {t("resetView")}
        </button>
        <button type="button" aria-label={t("zoomOut")} onClick={() => zoomRef.current?.(1.25)} style={{ border: "1px solid var(--border-strong)", background: "transparent", color: "var(--text-title)", borderRadius: 999, width: 44, height: 44, cursor: "pointer", fontSize: 18, fontWeight: 800 }}>−</button>
        <button type="button" aria-label={t("zoomIn")} onClick={() => zoomRef.current?.(0.8)} style={{ border: "1px solid var(--border-strong)", background: "transparent", color: "var(--text-title)", borderRadius: 999, width: 44, height: 44, cursor: "pointer", fontSize: 18, fontWeight: 800 }}>+</button>
        <button type="button" aria-label={`${t("speed")}: ${speed}×`} onClick={() => setSpeed((s) => (s >= 4 ? 0.5 : s * 2))} style={{ border: "1px solid var(--border-strong)", background: "transparent", color: "var(--text-title)", borderRadius: 999, padding: "5px 14px", cursor: "pointer", fontSize: 13, fontWeight: 700, minHeight: 44 }}>{speed}×</button>
        <button type="button" onClick={() => { setPlaying(false); setDay(0); }} style={{ border: "1px solid var(--border-strong)", background: "transparent", color: "var(--text-title)", borderRadius: 999, padding: "5px 14px", cursor: "pointer", fontSize: 13, fontWeight: 700, minHeight: 44 }}>{t("resetTime")}</button>
        <input
          type="range"
          min={0}
          max={7}
          step={0.01}
          value={day}
          aria-label={t("simTime")}
          onChange={(e) => { setPlaying(false); setDay(Number(e.target.value)); }}
          style={{ flex: "1 1 140px", minWidth: 0, accentColor: "#38bdf8" }}
        />
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-title)", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
          {formatDateTime(simDate, lang)}
        </span>
      </div>
      <p style={{ fontSize: 12, color: "var(--text-muted)", margin: "4px 2px 0" }}>
        {t("planetsNote")}
      </p>
    </div>
  );
}
