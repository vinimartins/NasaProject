import { useEffect, useRef, useState } from "react";
import { Approach, RADAR_RINGS, RadarPoint, radarRadius } from "../../domain/asteroids";

/**
 * Radar 3D com Three.js puro, carregado sob demanda (code-splitting):
 * @react-three/fiber+drei pesariam mais e exigiriam versões antigas para
 * React 17; three sozinho, lazy, só baixa quando o radar 3D é aberto.
 * Arraste para orbitar, role/pince para zoom, clique num ponto p/ detalhes.
 */
export function Radar3D({
  points,
  selectedId,
  onSelect,
  onFallback,
}: {
  points: RadarPoint[];
  selectedId?: string;
  onSelect: (item: Approach) => void;
  onFallback: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const stateRef = useRef({ points, selectedId, onSelect });
  stateRef.current = { points, selectedId, onSelect };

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
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        host.appendChild(renderer.domElement);
        renderer.domElement.style.touchAction = "pan-y";
        renderer.domElement.setAttribute("aria-label", "Radar 3D: arraste para girar, clique num asteroide");

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
        camera.position.set(0, 5.2, 7.4);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.minDistance = 3;
        controls.maxDistance = 14;
        controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        controls.autoRotateSpeed = 0.5;
        renderer.domElement.addEventListener("pointerdown", () => (controls.autoRotate = false), { once: true });

        scene.add(new THREE.AmbientLight(0x8899ff, 1.1));
        const sun = new THREE.DirectionalLight(0xffffff, 2.2);
        sun.position.set(5, 4, 3);
        scene.add(sun);

        // Terra no centro + atmosfera
        const earth = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 40, 40),
          new THREE.MeshStandardMaterial({ color: 0x2f7fe0, roughness: 0.55, emissive: 0x0a2a55 })
        );
        scene.add(earth);
        const atmosphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.47, 40, 40),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, side: THREE.BackSide })
        );
        scene.add(atmosphere);

        // Anéis de distância lunar (mesma escala log do 2D)
        const scale = (lunar: number) => radarRadius(lunar) / 46;
        RADAR_RINGS.forEach((lunar) => {
          const r = scale(lunar);
          const pts: InstanceType<typeof THREE.Vector3>[] = [];
          for (let i = 0; i <= 96; i++) {
            const a = (i / 96) * Math.PI * 2;
            pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
          }
          const ring = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineDashedMaterial({ color: 0x94b8ff, transparent: true, opacity: 0.4, dashSize: 0.09, gapSize: 0.07 })
          );
          ring.computeLineDistances();
          scene.add(ring);
        });

        const group = new THREE.Group();
        scene.add(group);
        const pickables: InstanceType<typeof THREE.Mesh>[] = [];
        const buildPoints = () => {
          pickables.length = 0;
          while (group.children.length) {
            const child = group.children.pop() as InstanceType<typeof THREE.Mesh>;
            group.remove(child);
            child.geometry?.dispose();
          }
          stateRef.current.points.forEach(({ item, x, y }) => {
            const px = (x - 200) / 46;
            const pz = (y - 200) / 46;
            const height = ((item.approachAt.getTime() % (7 * 86400000)) / (7 * 86400000) - 0.5) * 0.7;
            const selected = stateRef.current.selectedId === item.id;
            const mesh = new THREE.Mesh(
              new THREE.SphereGeometry(item.hazardous ? 0.085 : 0.065, 18, 18),
              new THREE.MeshStandardMaterial({
                color: item.hazardous ? 0xff7a90 : 0x6ee7ff,
                emissive: item.hazardous ? 0x7a1025 : 0x0a4a66,
                emissiveIntensity: selected ? 2.2 : 1,
              })
            );
            mesh.position.set(px, height, pz);
            if (selected) mesh.scale.setScalar(1.7);
            mesh.userData.item = item;
            group.add(mesh);
            pickables.push(mesh);
            const stem = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(px, 0, pz),
                new THREE.Vector3(px, height, pz),
              ]),
              new THREE.LineBasicMaterial({ color: 0x94b8ff, transparent: true, opacity: 0.25 })
            );
            group.add(stem);
          });
        };
        buildPoints();
        const rebuild = window.setInterval(() => {
          if ((buildPoints as any)._key !== stateRef.current.points.length + (stateRef.current.selectedId || "")) {
            (buildPoints as any)._key = stateRef.current.points.length + (stateRef.current.selectedId || "");
            buildPoints();
          }
        }, 400);

        const raycaster = new THREE.Raycaster();
        let downAt = 0;
        renderer.domElement.addEventListener("pointerdown", () => (downAt = Date.now()));
        renderer.domElement.addEventListener("pointerup", (event) => {
          if (Date.now() - downAt > 260) return; // foi arrasto, não clique
          const rect = renderer.domElement.getBoundingClientRect();
          const pointer = new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
          );
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObjects(pickables)[0];
          if (hit) stateRef.current.onSelect(hit.object.userData.item);
        });

        const resize = () => {
          const width = Math.max(240, Math.min(host!.clientWidth || 400, 520));
          const height = Math.min(width, 480);
          renderer.setSize(width, height, false);
          renderer.domElement.style.width = "100%";
          renderer.domElement.style.maxWidth = "100%";
          renderer.domElement.style.height = "auto";
          renderer.domElement.style.display = "block";
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        };
        resize();
        const observer = new ResizeObserver(resize);
        observer.observe(host);

        let frame = 0;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const animate = () => {
          frame = requestAnimationFrame(animate);
          if (!reduced) earth.rotation.y += 0.0022;
          controls.update();
          renderer.render(scene, camera);
        };
        animate();

        cleanup = () => {
          cancelAnimationFrame(frame);
          window.clearInterval(rebuild);
          observer.disconnect();
          controls.dispose();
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
  }, []);

  if (failed) {
    return (
      <div>
        <p>Seu navegador não abriu o 3D aqui.</p>
        <button type="button" onClick={onFallback}>Usar radar 2D</button>
      </div>
    );
  }
  return (
    <div
      ref={hostRef}
      style={{
        width: "100%",
        maxWidth: 520,
        minWidth: 0,
        overflow: "hidden",
        cursor: "grab",
        touchAction: "pan-y",
      }}
    />
  );
}
