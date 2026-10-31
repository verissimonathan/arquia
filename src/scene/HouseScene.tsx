import {
  Suspense,
  useMemo,
  useEffect,
  useState,
  Component,
  type ReactNode,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { PCFShadowMap } from "three";
import { OrbitControls, Html, Grid } from "@react-three/drei";
import type { House, FurnitureInstance, Pose } from "../domain/project";
import { HouseGeometry } from "./HouseGeometry";
import { Furniture } from "./Furniture";
import { bounds } from "../domain/geometry";
import {
  FirstPersonController,
  type Motion,
} from "../features/tour/FirstPersonController";
class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="scene-error">
        <h3>Não foi possível abrir a cena 3D.</h3>
        <p>
          Verifique se a aceleração gráfica está habilitada. Seu projeto
          continua disponível.
        </p>
        <button onClick={() => this.setState({ failed: false })}>
          Tentar novamente
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function ContextWatch({ onLost }: { onLost: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    el.addEventListener("webglcontextlost", lost);
    return () => el.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);
  return null;
}
export function HouseScene({
  house,
  items,
  mode,
  selected,
  onSelect,
  spawn,
  motion,
  onPose,
  quality = "high",
}: {
  house: House;
  items: FurnitureInstance[];
  mode: "editor" | "tour";
  selected?: string | null;
  onSelect?: (id: string) => void;
  spawn?: Pose;
  motion?: React.RefObject<Motion>;
  onPose?: (p: Pose) => void;
  quality?: "high" | "low";
}) {
  const [lost, setLost] = useState(false);
  const [generation, setGeneration] = useState(0);
  const b = useMemo(
    () => bounds(house.rooms.flatMap((r) => r.polygon)),
    [house],
  );
  const center: [number, number, number] = [
    (b.minX + b.maxX) / 2,
    0,
    (b.minZ + b.maxZ) / 2,
  ];
  return (
    <SceneBoundary>
      {lost && (
        <div className="scene-error context-overlay" role="alert">
          <h3>A cena 3D foi interrompida.</h3>
          <p>
            Seu projeto continua salvo. Reabra a visualização para continuar.
          </p>
          <button
            onClick={() => {
              setGeneration((v) => v + 1);
              setLost(false);
            }}
          >
            Reabrir visualização
          </button>
        </div>
      )}
      <Canvas
        key={mode + generation}
        shadows={quality === "high" ? { type: PCFShadowMap } : false}
        dpr={[1, quality === "high" ? 1.7 : 1]}
        camera={{
          position:
            mode === "tour"
              ? [spawn?.x ?? 2.5, 1.65, spawn?.z ?? 3]
              : [center[0] + 9, 11, center[2] + 10],
          fov: mode === "tour" ? 70 : 42,
          near: 0.05,
          far: 150,
        }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.domElement.setAttribute("role", "img");
          gl.domElement.setAttribute(
            "aria-label",
            mode === "tour"
              ? "Tour 3D em primeira pessoa"
              : "Maquete 3D editável",
          );
          gl.domElement.style.touchAction = "none";
        }}
      >
        <ContextWatch onLost={() => setLost(true)} />
        <color
          attach="background"
          args={[mode === "tour" ? "#dce6d8" : "#e8eade"]}
        />
        <ambientLight intensity={0.65} />
        <hemisphereLight args={["#fff8e8", "#b4c0a4", 1.1]} />
        <directionalLight
          position={[1, 8, 2]}
          intensity={2.4}
          castShadow
          shadow-mapSize={quality === "high" ? [2048, 2048] : [512, 512]}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-normalBias={0.035}
        />
        <directionalLight position={[10, 5, 9]} intensity={0.6} />
        <Suspense
          fallback={
            <Html center>
              <div className="loading-chip">Preparando sua casa…</div>
            </Html>
          }
        >
          <HouseGeometry house={house} mode={mode} />
          {items.map((item) => (
            <Furniture
              key={item.id}
              item={item}
              selected={mode === "editor" && item.id === selected}
              onSelect={mode === "editor" ? onSelect : undefined}
            />
          ))}
          {mode === "editor" && (
            <>
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[center[0], -0.13, center[2]]}
                receiveShadow
              >
                <planeGeometry args={[200, 200]} />
                <meshStandardMaterial color="#e2e6d8" roughness={1} />
              </mesh>
              <Grid
                position={[center[0], -0.12, center[2]]}
                args={[40, 40]}
                cellSize={1}
                cellThickness={0.3}
                cellColor="#bfc9b9"
                sectionColor="#bfc9b9"
                sectionThickness={0.35}
                sectionSize={5}
                fadeDistance={25}
              />
              <OrbitControls
                makeDefault
                target={center}
                minDistance={5}
                maxDistance={24}
                minPolarAngle={0.12}
                maxPolarAngle={Math.PI / 2 - 0.05}
              />
            </>
          )}
          {mode === "tour" && spawn && motion && onPose && (
            <FirstPersonController
              house={house}
              items={items}
              spawn={spawn}
              motion={motion}
              onPose={onPose}
            />
          )}
        </Suspense>
      </Canvas>
    </SceneBoundary>
  );
}
