import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  Move,
  Eye,
  MapPin,
} from "lucide-react";
import type { TourSnapshot, Pose } from "../../domain/project";
import { findSafeSpawn } from "../../domain/geometry";
import { HouseScene } from "../../scene/LazyHouseScene";
import type { Motion } from "./FirstPersonController";
export function TourPage({
  tour,
  onBack,
  stale,
}: {
  tour: TourSnapshot;
  onBack: () => void;
  stale: boolean;
}) {
  const [roomId, setRoom] = useState(tour.house.rooms[0].id);
  const spawn = useMemo(
    () => findSafeSpawn(tour.house, tour.furniture, roomId),
    [tour, roomId],
  );
  const motion = useRef<Motion>({ forward: 0, right: 0 });
  const [pose, setPose] = useState<Pose>(spawn ?? { x: 0, z: 0, yaw: 0 });
  const [help, setHelp] = useState(true);
  const [quality, setQuality] = useState<"high" | "low">("high");
  const [roomError, setRoomError] = useState("");
  const move = (forward: number, right: number) => {
    motion.current = { forward, right };
  };
  return (
    <section className="tour-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">BEM-VINDO AO SEU NOVO PONTO DE VISTA</div>
          <h1>Entre. Imagine. Sinta em casa.</h1>
          <p>A mesma casa que você decorou, agora vista por dentro.</p>
        </div>
        <button className="button outline" onClick={onBack}>
          <ArrowLeft size={16} /> Voltar a decorar
        </button>
      </div>
      {stale && (
        <div className="notice">
          Você está explorando uma versão anterior. Volte à maquete e confirme
          para atualizar o tour.
        </div>
      )}
      <div className="tour-viewport">
        <div className="tour-top">
          <span className="tour-label">
            <span className="live-dot" /> TOUR EM PRIMEIRA PESSOA
          </span>
          <button
            className="glass-button"
            onClick={() => setQuality(quality === "high" ? "low" : "high")}
          >
            Qualidade {quality === "high" ? "alta" : "leve"}
          </button>
        </div>
        {spawn ? (
          <HouseScene
            house={tour.house}
            items={tour.furniture}
            mode="tour"
            spawn={spawn}
            motion={motion}
            onPose={setPose}
            quality={quality}
          />
        ) : (
          <div className="scene-error">
            <h3>Não encontramos uma entrada livre neste cômodo.</h3>
            <p>Volte à maquete e libere espaço entre os móveis.</p>
          </div>
        )}
        <div className="crosshair" aria-hidden="true" />
        <div className="tour-room-bar">
          <MapPin size={14} />
          <select
            aria-label="Ir para cômodo"
            value={roomId}
            onChange={(e) => {
              const id = e.target.value;
              if (findSafeSpawn(tour.house, tour.furniture, id)) {
                setRoom(id);
                setRoomError("");
              } else
                setRoomError(
                  "Não há um ponto de entrada livre neste cômodo. Ajuste os móveis na maquete.",
                );
            }}
          >
            {tour.house.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        {help && (
          <div className="tour-help">
            <div className="help-icon">
              <Eye size={21} />
            </div>
            <h3>Sua casa, por dentro.</h3>
            <p>
              Arraste a tela para olhar ao redor.
              <br />
              Use W A S D, as setas do teclado ou os controles abaixo para
              caminhar.
            </p>
            <button className="button primary" onClick={() => setHelp(false)}>
              Vamos explorar <ArrowRight size={15} />
            </button>
          </div>
        )}
        <div className="walk-controls" aria-label="Controles de caminhada">
          {[
            { label: "Caminhar para frente", icon: ArrowUp, f: 1, r: 0 },
            { label: "Caminhar à esquerda", icon: ArrowLeft, f: 0, r: -1 },
            { label: "Caminhar para trás", icon: ArrowDown, f: -1, r: 0 },
            { label: "Caminhar à direita", icon: ArrowRight, f: 0, r: 1 },
          ].map((c) => (
            <button
              key={c.label}
              aria-label={c.label}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                move(c.f, c.r);
              }}
              onPointerUp={() => move(0, 0)}
              onPointerCancel={() => move(0, 0)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  move(c.f, c.r);
                }
              }}
              onKeyUp={() => move(0, 0)}
              onBlur={() => move(0, 0)}
            >
              <c.icon size={20} />
            </button>
          ))}
        </div>
        <span className="tour-hint">
          <Move size={13} /> Arraste para olhar ao redor
        </span>
      </div>
      {roomError && (
        <div className="notice" role="alert">
          {roomError}
        </div>
      )}
      <div className="editor-footer">
        <span>Altura dos olhos: 1,65 m · móveis e paredes em escala</span>
        <output data-testid="camera-position" className="pose-readout">
          x {pose.x.toFixed(2)} · z {pose.z.toFixed(2)}
        </output>
        <span>Revisão {tour.sourceRevision}</span>
      </div>
    </section>
  );
}
