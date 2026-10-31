import { useMemo, useEffect } from "react";
import {
  Shape,
  ShapeGeometry,
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  DoubleSide,
} from "three";
import type { House, Room } from "../domain/project";
import { buildWallSegments } from "../domain/geometry";
function floorTexture(tile: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext("2d")!;
  c.fillStyle = tile ? "#d2cec0" : "#c3a27b";
  c.fillRect(0, 0, 512, 512);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  if (tile) {
    c.strokeStyle = "#b9b5a8";
    c.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, 512);
      c.moveTo(0, i);
      c.lineTo(512, i);
      c.stroke();
    }
  } else
    for (let row = 0; row < 8; row++) {
      const y = row * 64;
      c.fillStyle = `hsl(33 30% ${62 + rand() * 9}%)`;
      c.fillRect(0, y, 512, 63);
      for (let i = 0; i < 90; i++) {
        c.strokeStyle = `rgba(82,53,23,${rand() * 0.12})`;
        c.lineWidth = 0.3 + rand();
        c.beginPath();
        c.moveTo(rand() * 512, y + rand() * 60);
        c.lineTo(rand() * 512, y + rand() * 60);
        c.stroke();
      }
      c.fillStyle = "#947b5a";
      c.fillRect((row % 2) * 256, y, 1, 64);
    }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(0.4, 0.4);
  t.anisotropy = 8;
  return t;
}
function Floor({
  room,
  height = 0,
  ceiling = false,
}: {
  room: Room;
  height?: number;
  ceiling?: boolean;
}) {
  const geometry = useMemo(() => {
    const s = new Shape();
    room.polygon.forEach((p, i) =>
      i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]),
    );
    s.closePath();
    return new ShapeGeometry(s);
  }, [room]);
  const texture = useMemo(
    () => floorTexture(room.floor === "tile"),
    [room.floor],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      texture.dispose();
    },
    [geometry, texture],
  );
  return (
    <mesh
      geometry={geometry}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, height, 0]}
      receiveShadow
    >
      <meshStandardMaterial
        map={ceiling ? null : texture}
        color={ceiling ? "#f3f0e7" : "white"}
        roughness={0.83}
        side={DoubleSide}
      />
    </mesh>
  );
}
export function HouseGeometry({
  house,
  mode,
}: {
  house: House;
  mode: "editor" | "tour";
}) {
  const segments = useMemo(() => buildWallSegments(house), [house]);
  return (
    <group>
      {house.rooms.map((r) => (
        <Floor key={r.id} room={r} />
      ))}
      {mode === "tour" &&
        house.rooms.map((r) => (
          <Floor
            key={"ceiling" + r.id}
            room={r}
            ceiling
            height={house.ceilingHeight}
          />
        ))}
      {segments.map((s, i) => {
        const low = s.center[1] - s.size[1] / 2,
          high = Math.min(
            s.center[1] + s.size[1] / 2,
            mode === "editor" ? 1.0 : 100,
          );
        if (high <= low) return null;
        return (
          <group key={i}>
            <mesh
              position={[s.center[0], (low + high) / 2, s.center[2]]}
              rotation={[0, s.yaw, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[s.size[0], high - low, s.size[2]]} />
              <meshStandardMaterial
                color={s.wallId === "north" ? "#e6e5d5" : "#f0ede4"}
                roughness={0.9}
              />
            </mesh>
            {low < 0.01 && (
              <mesh
                position={[s.center[0], 0.045, s.center[2]]}
                rotation={[0, s.yaw, 0]}
                receiveShadow
              >
                <boxGeometry args={[s.size[0], 0.09, s.size[2] + 0.025]} />
                <meshStandardMaterial color="#e3dbc9" roughness={0.65} />
              </mesh>
            )}
          </group>
        );
      })}
      {house.openings
        .filter((o) => o.kind === "window")
        .map((o) => {
          const w = house.walls.find((w) => w.id === o.wallId)!;
          const dx = w.b[0] - w.a[0],
            dz = w.b[1] - w.a[1],
            len = Math.hypot(dx, dz),
            t = (o.offset + o.width / 2) / len;
          return (
            <group
              key={o.id}
              position={[
                w.a[0] + dx * t,
                o.sill + o.height / 2,
                w.a[1] + dz * t,
              ]}
              rotation={[0, -Math.atan2(dz, dx), 0]}
              visible={mode === "tour"}
            >
              <mesh>
                <boxGeometry args={[o.width, o.height, 0.025]} />
                <meshPhysicalMaterial
                  color="#dae7db"
                  transparent
                  opacity={0.12}
                  roughness={0.08}
                  metalness={0.08}
                  depthWrite={false}
                />
              </mesh>
              {[-1, 1].map((n) => (
                <group key={n}>
                  <mesh position={[n * (o.width / 2 - 0.025), 0, 0]}>
                    <boxGeometry args={[0.05, o.height, 0.08]} />
                    <meshStandardMaterial color="#e3d6be" />
                  </mesh>
                  <mesh position={[0, n * (o.height / 2 - 0.025), 0]}>
                    <boxGeometry args={[o.width, 0.05, 0.08]} />
                    <meshStandardMaterial color="#e3d6be" />
                  </mesh>
                </group>
              ))}
              <mesh>
                <boxGeometry args={[0.04, o.height, 0.07]} />
                <meshStandardMaterial color="#e3d6be" />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}
