import { useMemo, Suspense } from "react";
import { useGLTF, Edges } from "@react-three/drei";
import type { FurnitureInstance } from "../domain/project";
import { getCatalogItem } from "../features/editor/catalog";
function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const copy = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      o.castShadow = true;
      o.receiveShadow = true;
    });
    return c;
  }, [scene]);
  return <primitive object={copy} />;
}
export function Furniture({
  item,
  selected,
  onSelect,
}: {
  item: FurnitureInstance;
  selected?: boolean;
  onSelect?: (id: string) => void;
}) {
  const c = getCatalogItem(item.catalogId);
  return (
    <group
      position={[item.pose.x, 0, item.pose.z]}
      rotation={[0, item.pose.yaw, 0]}
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation();
          onSelect(item.id);
        }
      }}
    >
      <Suspense
        fallback={
          <mesh position={[0, c.dimensions[1] / 2, 0]}>
            <boxGeometry args={c.dimensions} />
            <meshStandardMaterial color="#d2d3c5" wireframe />
          </mesh>
        }
      >
        <Model url={c.modelUrl} />
      </Suspense>
      {selected && (
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry
            args={[c.dimensions[0] + 0.14, c.dimensions[2] + 0.14]}
          />
          <meshBasicMaterial color="#668c67" transparent opacity={0.2} />
          <Edges color="#426c50" />
        </mesh>
      )}
    </group>
  );
}
