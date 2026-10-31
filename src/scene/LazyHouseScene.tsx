import { lazy, Suspense, ComponentProps } from "react";
const Scene = lazy(() =>
  import("./HouseScene").then((module) => ({ default: module.HouseScene })),
);
export function HouseScene(props: ComponentProps<typeof Scene>) {
  return (
    <Suspense
      fallback={
        <div className="scene-error">
          <p>Preparando sua casa em 3D…</p>
        </div>
      }
    >
      <Scene {...props} />
    </Suspense>
  );
}
