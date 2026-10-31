import { useState } from "react";
import { ArrowRight, ArrowLeft, Check, Info, RefreshCw } from "lucide-react";
import type { Project, House, Interpretation } from "../../domain/project";
import { polygonArea, bounds } from "../../domain/geometry";
import { reviewIssues } from "./review";
import { ChatGPTConnect } from "../auth/ChatGPTConnect";
export function ReviewPage({
  project,
  interpretation,
  onConfirm,
  onBack,
  onInterpret,
  busy,
  canInterpret,
}: {
  project: Project;
  interpretation: Interpretation | null;
  onConfirm: (house: House) => void;
  onBack: () => void;
  onInterpret: (model: string, ceilingHeight: number) => void;
  busy: boolean;
  canInterpret: boolean;
}) {
  const [house, setHouse] = useState<House | null>(() =>
    structuredClone(interpretation?.house ?? project.house),
  );
  const [checked, setChecked] = useState(false);
  const [model, setModel] = useState("");
  const [measuredCeiling, setMeasuredCeiling] = useState("");
  const issues = house ? reviewIssues(house, interpretation?.issues ?? []) : [];
  const b = house ? bounds(house.rooms.flatMap((r) => r.polygon)) : null;
  return (
    <section className="intake-page review-page">
      <div className="eyebrow">02 / CONFERIR PARA IMAGINAR MELHOR</div>
      <h1>
        Os detalhes fazem a diferença<span className="title-dot">.</span>
      </h1>
      <p className="page-description">
        Confira o que entendemos antes de dar volume à sua casa.
      </p>
      {project.isDemo && (
        <div className="demo-notice">
          <Info size={16} /> Esta é uma planta de exemplo de 68 m². Ela não foi
          gerada a partir dos seus arquivos.
        </div>
      )}
      {!house ? (
        <div className="review-empty">
          <div className="upload-icon">
            <RefreshCw size={25} />
          </div>
          <h2>Seus materiais estão salvos.</h2>
          <p>
            {canInterpret
              ? "Conecte seu ChatGPT e escolha um modelo para interpretar a planta. As imagens só serão enviadas para análise quando você clicar em interpretar."
              : "Seus materiais estão guardados. A leitura pelo plano ChatGPT está disponível na versão local; a integração com o site hospedado ainda precisa ser habilitada. Você já pode explorar, decorar e salvar a casa de exemplo."}
          </p>
          <div className="saved-materials">
            {project.materials.map((m) => (
              <span key={m.id}>
                <Check size={13} />
                {m.name} {m.roomName && `· ${m.roomName}`}
              </span>
            ))}
          </div>
          {interpretation?.issues.map((i, j) => (
            <div className="notice" key={j}>
              {i.message}
            </div>
          ))}
          {canInterpret && (
            <ChatGPTConnect projectId={project.id} onModelSelected={setModel} />
          )}
          <label className="measurement">
            Altura medida do teto
            <div>
              <input
                aria-label="Altura medida do teto"
                type="number"
                min="2"
                max="6"
                step=".05"
                placeholder="Ex.: 2,70"
                value={measuredCeiling}
                onChange={(e) => setMeasuredCeiling(e.target.value)}
              />
              <span>m</span>
            </div>
          </label>
          <button
            className="button primary"
            disabled={
              !canInterpret ||
              !model ||
              !measuredCeiling ||
              Number(measuredCeiling) < 2 ||
              Number(measuredCeiling) > 6 ||
              busy
            }
            onClick={() => onInterpret(model, Number(measuredCeiling))}
          >
            {busy ? "Interpretando…" : "Interpretar minha planta"}
            <ArrowRight size={16} />
          </button>
        </div>
      ) : (
        <div className="review-grid">
          <div className="plan-card">
            <div className="panel-label">
              PLANTA INTERPRETADA <span>METROS</span>
            </div>
            <svg
              viewBox={`${b!.minX - 0.8} ${b!.minZ - 0.7} ${b!.maxX - b!.minX + 1.6} ${b!.maxZ - b!.minZ + 1.4}`}
              aria-label="Planta identificada"
            >
              <defs>
                <pattern
                  id="planGrid"
                  width=".5"
                  height=".5"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M .5 0 L 0 0 0 .5"
                    fill="none"
                    stroke="#dfe5d8"
                    strokeWidth=".012"
                  />
                </pattern>
              </defs>
              <rect
                x={b!.minX - 0.7}
                y={b!.minZ - 0.7}
                width={b!.maxX - b!.minX + 1.4}
                height={b!.maxZ - b!.minZ + 1.4}
                fill="url(#planGrid)"
              />
              {house.rooms.map((r) => {
                const rb = bounds(r.polygon);
                return (
                  <g key={r.id}>
                    <polygon
                      points={r.polygon.map((p) => p.join(",")).join(" ")}
                      fill={r.floor === "wood" ? "#e4e8d9" : "#ecebe2"}
                      stroke="none"
                    />
                    <text
                      x={(rb.minX + rb.maxX) / 2}
                      y={(rb.minZ + rb.maxZ) / 2}
                      textAnchor="middle"
                      fontSize=".25"
                      fill="#46624b"
                    >
                      {r.name}
                    </text>
                    <text
                      x={(rb.minX + rb.maxX) / 2}
                      y={(rb.minZ + rb.maxZ) / 2 + 0.4}
                      textAnchor="middle"
                      fontSize=".2"
                      fill="#87917c"
                    >
                      {polygonArea(r.polygon).toFixed(1)} m²
                    </text>
                  </g>
                );
              })}
              {house.walls.map((w) => (
                <line
                  key={w.id}
                  x1={w.a[0]}
                  y1={w.a[1]}
                  x2={w.b[0]}
                  y2={w.b[1]}
                  stroke="#4c6852"
                  strokeWidth={w.thickness}
                />
              ))}
              {house.openings.map((o) => {
                const w = house.walls.find((w) => w.id === o.wallId)!;
                const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
                return (
                  <line
                    key={o.id}
                    x1={w.a[0] + ((w.b[0] - w.a[0]) * o.offset) / len}
                    y1={w.a[1] + ((w.b[1] - w.a[1]) * o.offset) / len}
                    x2={
                      w.a[0] + ((w.b[0] - w.a[0]) * (o.offset + o.width)) / len
                    }
                    y2={
                      w.a[1] + ((w.b[1] - w.a[1]) * (o.offset + o.width)) / len
                    }
                    stroke={o.kind === "door" ? "#f8f8f0" : "#b1c8bd"}
                    strokeWidth={w.thickness + 0.025}
                  />
                );
              })}
            </svg>
            <small>O modelo 3D usará estas medidas e aberturas.</small>
          </div>
          <div className="review-details">
            <h2>Uma última conferência</h2>
            <p>Confirme as medidas que precisam da sua atenção.</p>
            <label className="measurement">
              Altura do teto
              <div>
                <input
                  aria-label="Altura do teto"
                  type="number"
                  min="2"
                  max="6"
                  step=".05"
                  value={house.ceilingHeight}
                  onChange={(e) => {
                    const height = Number(e.target.value);
                    setHouse({
                      ...house,
                      ceilingHeight: height,
                      walls: house.walls.map((w) => ({ ...w, height })),
                    });
                    setChecked(false);
                  }}
                />
                <span>m</span>
              </div>
            </label>
            {house.openings
              .filter((o) => o.kind === "window")
              .map((o) => (
                <label className="measurement" key={o.id}>
                  Largura da janela {o.id}
                  <div>
                    <input
                      aria-label={"Largura da janela " + o.id}
                      type="number"
                      min=".3"
                      max="5"
                      step=".05"
                      value={o.width}
                      onChange={(e) => {
                        setHouse({
                          ...house,
                          openings: house.openings.map((v) =>
                            v.id === o.id
                              ? { ...v, width: Number(e.target.value) }
                              : v,
                          ),
                        });
                        setChecked(false);
                      }}
                    />
                    <span>m</span>
                  </div>
                </label>
              ))}
            {issues.map((i, j) => (
              <div className="notice" key={j}>
                {i.message}
              </div>
            ))}
            {interpretation?.notes.map((n, i) => (
              <p className="fineprint" key={i}>
                {n}
              </p>
            ))}
            <label className="confirm-check">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              <span>
                Conferi os cômodos, as medidas e as aberturas da planta.
              </span>
            </label>
            <div className="fineprint">
              Depois de gerar a casa, você poderá editar os móveis. A estrutura
              fica fixa.
            </div>
          </div>
        </div>
      )}
      <div className="intake-footer">
        <button className="button outline" onClick={onBack}>
          <ArrowLeft size={15} /> Voltar
        </button>
        {house && (
          <button
            className="button primary"
            disabled={!checked || issues.length > 0 || busy}
            onClick={() => onConfirm(house)}
          >
            Confirmar e gerar maquete
            <ArrowRight size={17} />
          </button>
        )}
      </div>
    </section>
  );
}
