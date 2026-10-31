import { useEffect, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { canWalk } from "../../domain/geometry";
import type { House, FurnitureInstance, Pose } from "../../domain/project";
export type Motion = { forward: number; right: number };
export function FirstPersonController({
  house,
  items,
  spawn,
  motion,
  onPose,
}: {
  house: House;
  items: FurnitureInstance[];
  spawn: Pose;
  motion: React.RefObject<Motion>;
  onPose: (p: Pose) => void;
}) {
  const { camera, gl } = useThree();
  const pose = useRef({ ...spawn });
  const pitch = useRef(0);
  const keys = useRef(new Set<string>());
  const elapsed = useRef(0);
  useEffect(() => {
    pose.current = { ...spawn };
    pitch.current = 0;
    camera.position.set(spawn.x, 1.65, spawn.z);
  }, [spawn, camera]);
  useEffect(() => {
    let dragging = false,
      lastX = 0,
      lastY = 0;
    const el = gl.domElement;
    const keyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select,button"))
        return;
      if (
        [
          "KeyW",
          "KeyS",
          "KeyA",
          "KeyD",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(e.code)
      ) {
        e.preventDefault();
        keys.current.add(e.code);
      }
    };
    const keyUp = (e: KeyboardEvent) => keys.current.delete(e.code);
    const reset = () => {
      keys.current.clear();
      dragging = false;
      motion.current = { forward: 0, right: 0 };
    };
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      pose.current.yaw -= (e.clientX - lastX) * 0.004;
      pitch.current = Math.max(
        -1.25,
        Math.min(1.25, pitch.current - (e.clientY - lastY) * 0.004),
      );
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const up = () => {
      dragging = false;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      reset();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [gl, motion]);
  useFrame((_, dt) => {
    const k = keys.current;
    const forward =
      Number(k.has("KeyW") || k.has("ArrowUp")) -
      Number(k.has("KeyS") || k.has("ArrowDown")) +
      motion.current.forward;
    const right =
      Number(k.has("KeyD") || k.has("ArrowRight")) -
      Number(k.has("KeyA") || k.has("ArrowLeft")) +
      motion.current.right;
    const p = pose.current,
      step =
        (Math.min(dt, 0.04) * 1.65) / Math.max(1, Math.hypot(forward, right));
    const dx = (-Math.sin(p.yaw) * forward + Math.cos(p.yaw) * right) * step,
      dz = (-Math.cos(p.yaw) * forward - Math.sin(p.yaw) * right) * step;
    if (dx || dz) {
      let next = { ...p, x: p.x + dx };
      if (canWalk(house, items, p, next)) p.x = next.x;
      next = { ...p, z: p.z + dz };
      if (canWalk(house, items, p, next)) p.z = next.z;
    }
    camera.position.set(p.x, 1.65, p.z);
    camera.rotation.set(pitch.current, p.yaw, 0, "YXZ");
    elapsed.current += dt;
    if (elapsed.current > 0.25) {
      onPose({ ...p });
      elapsed.current = 0;
    }
  });
  return null;
}
