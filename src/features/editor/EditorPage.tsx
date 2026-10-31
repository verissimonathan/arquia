import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  RotateCw,
  Trash2,
  Plus,
  Sofa,
  Armchair,
  BedDouble,
  Leaf,
  LampFloor,
  Table2,
  Check,
  Move,
  Eye,
  Box,
  ChevronRight,
} from "lucide-react";
import { HouseScene } from "../../scene/LazyHouseScene";
import { canPlace, bounds, polygonArea } from "../../domain/geometry";
import {
  editFurniture,
  type Project,
  type FurnitureInstance,
} from "../../domain/project";
import { catalog, getCatalogItem } from "./catalog";
const icons: Record<string, typeof Sofa> = {
  sofa: Sofa,
  armchair: Armchair,
  bed: BedDouble,
  plant: Leaf,
  lamp: LampFloor,
  table: Table2,
  chair: Armchair,
  counter: Box,
};
export function EditorPage({
  project,
  onChange,
  onTour,
  onSave,
  saving,
  saveStatus,
  notify,
  tourStale,
  onOpenTour,
  hasTour,
  onSaveCopy,
  onReload,
}: {
  project: Project;
  onChange: (p: Project) => void;
  onTour: () => void;
  onSave: () => void;
  saving: boolean;
  saveStatus: string;
  notify: (s: string) => void;
  tourStale: boolean;
  hasTour: boolean;
  onOpenTour: () => void;
  onSaveCopy: () => void;
  onReload: () => void;
}) {
  const house = project.house!;
  const [roomId, setRoom] = useState(house.rooms[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [category, setCategory] = useState("Todos");
  const [quality, setQuality] = useState<"high" | "low">("high");
  const item = project.furniture.find((i) => i.id === selected);
  const room = house.rooms.find((r) => r.id === roomId)!;
  function update(candidate: FurnitureInstance) {
    const result = canPlace(house, project.furniture, candidate);
    if (!result.allowed) {
      notify(result.reason!);
      return;
    }
    onChange(
      editFurniture(project, {
        type: "pose",
        id: candidate.id,
        pose: candidate.pose,
      }),
    );
  }
  function add(id: string) {
    const b = bounds(room.polygon);
    let candidate: FurnitureInstance | null = null;
    for (let z = b.minZ + 0.4; z < b.maxZ && !candidate; z += 0.3)
      for (let x = b.minX + 0.4; x < b.maxX && !candidate; x += 0.3) {
        const c: FurnitureInstance = {
          id: crypto.randomUUID(),
          catalogId: getCatalogItem(id).id,
          roomId,
          pose: { x, z, yaw: 0 },
        };
        if (canPlace(house, project.furniture, c).allowed) candidate = c;
      }
    if (!candidate) {
      notify("Não há espaço livre para esse móvel neste cômodo.");
      return;
    }
    onChange(editFurniture(project, { type: "add", item: candidate }));
    setSelected(candidate.id);
  }
  const delta = (x: number, z: number) => {
    if (item)
      update({
        ...item,
        pose: { ...item.pose, x: item.pose.x + x, z: item.pose.z + z },
      });
  };
  return (
    <section className="editor-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SEU ESPAÇO, SUAS POSSIBILIDADES</div>
          <h1>
            {project.name}
            <span className="title-dot">.</span>
          </h1>
          <p>Explore os ambientes e encontre o lugar de cada ideia.</p>
        </div>
        <div className="heading-actions">
          <span className="save-state" role="status">
            <span
              className={
                saveStatus.includes("Erro") ? "status-dot error" : "status-dot"
              }
            />
            {saveStatus}
          </span>
          <button className="button outline" onClick={onSave} disabled={saving}>
            Salvar projeto
          </button>
          <button className="button primary" onClick={onTour} disabled={saving}>
            <Eye size={16} /> Confirmar e gerar tour <ChevronRight size={16} />
          </button>
        </div>
      </div>
      {saveStatus === "Conflito de versão" && (
        <div className="notice" role="alert">
          Este projeto mudou em outra aba. Suas alterações continuam aqui.
          <div className="conflict-actions">
            <button className="button outline" onClick={onSaveCopy}>
              Salvar minhas alterações como cópia
            </button>
            <button className="button outline" onClick={onReload}>
              Reabrir versão salva
            </button>
          </div>
        </div>
      )}
      <div className="workspace">
        <aside className="rooms-panel">
          <div className="panel-label">
            AMBIENTES{" "}
            <span>{house.rooms.length.toString().padStart(2, "0")}</span>
          </div>
          <div className="house-summary">
            <Box size={19} />
            <div>
              <strong>Minha casa</strong>
              <small>
                {house.rooms
                  .reduce((a, r) => a + polygonArea(r.polygon), 0)
                  .toFixed(0)}{" "}
                m² · 1 pavimento
              </small>
            </div>
          </div>
          <div className="room-list">
            {house.rooms.map((r, i) => (
              <button
                key={r.id}
                className={"room-option " + (roomId === r.id ? "active" : "")}
                onClick={() => {
                  setRoom(r.id);
                  setSelected(null);
                }}
              >
                <span className="room-number">0{i + 1}</span>
                <span>
                  {r.name}
                  <small>{polygonArea(r.polygon).toFixed(1)} m²</small>
                </span>
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
          <div className="room-help">
            <div className="mini-plan">⌂</div>
            <strong>Uma nova perspectiva</strong>
            <p>
              Monte com calma. Quando estiver pronto, entre na casa para ver
              tudo de perto.
            </p>
          </div>
          <button
            className="text-button quality"
            onClick={() => setQuality(quality === "high" ? "low" : "high")}
          >
            Qualidade: {quality === "high" ? "alta" : "leve"}
          </button>
        </aside>
        <div className="scene-panel">
          <div className="scene-topbar">
            <span>
              <span className="live-dot" /> MAQUETE 3D
            </span>
            <span>
              {project.isDemo ? "CASA DE EXEMPLO" : "PLANTA CONFIRMADA"}
            </span>
          </div>
          <HouseScene
            house={house}
            items={project.furniture}
            mode="editor"
            selected={selected}
            onSelect={(id) => {
              setSelected(id);
              const i = project.furniture.find((i) => i.id === id);
              if (i) setRoom(i.roomId);
            }}
            quality={quality}
          />
          <div className="scene-bottom">
            <span>
              <Move size={13} /> Arraste para girar · role para aproximar
            </span>
            <span>Escala real · metros</span>
          </div>
          <div className="scene-view-chip">
            <Box size={14} /> Vista da casa
          </div>
        </div>
        <aside className="catalog-panel">
          <div className="panel-label">
            DECORE DO SEU JEITO <Plus size={15} />
          </div>
          <h2>O que vamos adicionar?</h2>
          <div className="catalog-tabs">
            {["Todos", "Sala", "Quarto", "Decoração", "Cozinha"].map((c) => (
              <button
                key={c}
                className={category === c ? "active" : ""}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="catalog-grid">
            {catalog
              .filter((c) => category === "Todos" || c.category === category)
              .map((c) => {
                const Icon = icons[c.id];
                return (
                  <button
                    className="catalog-card"
                    key={c.id}
                    onClick={() => add(c.id)}
                    aria-label={"Adicionar " + c.name}
                  >
                    <span
                      className="furniture-thumb"
                      style={{ background: c.color + "22", color: c.color }}
                    >
                      <Icon strokeWidth={1.1} size={44} />
                      <span className="add-badge">
                        <Plus size={12} />
                      </span>
                    </span>
                    <strong>{c.name}</strong>
                    <small>
                      {c.dimensions[0].toFixed(2)} ×{" "}
                      {c.dimensions[2].toFixed(2)} m
                    </small>
                  </button>
                );
              })}
          </div>
          {item ? (
            <div className="selected-controls">
              <div className="selected-title">
                <Check size={14} />
                <strong>{getCatalogItem(item.catalogId).name}</strong>
              </div>
              <p>Posicione no cômodo</p>
              <div className="move-controls">
                <button
                  title="Mover para cima"
                  aria-label="Mover para cima"
                  onClick={() => delta(0, -0.15)}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  title="Mover à esquerda"
                  aria-label="Mover à esquerda"
                  onClick={() => delta(-0.15, 0)}
                >
                  <ArrowLeft size={16} />
                </button>
                <button
                  title="Mover para baixo"
                  aria-label="Mover para baixo"
                  onClick={() => delta(0, 0.15)}
                >
                  <ArrowDown size={16} />
                </button>
                <button
                  title="Mover à direita"
                  aria-label="Mover à direita"
                  onClick={() => delta(0.15, 0)}
                >
                  <ArrowRight size={16} />
                </button>
                <button
                  title="Girar 15 graus"
                  aria-label="Girar móvel"
                  onClick={() =>
                    update({
                      ...item,
                      pose: { ...item.pose, yaw: item.pose.yaw + Math.PI / 12 },
                    })
                  }
                >
                  <RotateCw size={16} />
                </button>
                <button
                  title="Remover"
                  aria-label="Remover móvel"
                  onClick={() => {
                    onChange(
                      editFurniture(project, { type: "remove", id: item.id }),
                    );
                    setSelected(null);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="pose-readout">
                x {item.pose.x.toFixed(2)} m · z {item.pose.z.toFixed(2)} m ·{" "}
                {Math.round((item.pose.yaw * 180) / Math.PI) % 360}°
              </div>
            </div>
          ) : (
            <div className="catalog-tip">
              <Move size={17} />
              <p>
                Adicione um móvel ou selecione um na maquete para posicionar e
                girar.
              </p>
            </div>
          )}
        </aside>
      </div>
      <div className="editor-footer">
        <span>
          <Check size={14} /> Paredes e medidas preservadas · móveis em escala
          real
        </span>
        {hasTour && (
          <button className="text-button" onClick={onOpenTour}>
            <Eye size={14} />
            {tourStale
              ? "Ver tour anterior · desatualizado"
              : "Abrir tour confirmado"}{" "}
            →
          </button>
        )}
        <span>{project.furniture.length} itens no projeto</span>
      </div>
    </section>
  );
}
