import { useEffect, useState } from "react";
import { Plus, ArrowUpRight, Box, Clock3 } from "lucide-react";
import type { Project } from "../../domain/project";
import { listProjects } from "./project-api";
export function ProjectsPage({
  authenticated,
  onOpen,
  onNew,
  onLogin,
  onDemo,
}: {
  authenticated: boolean;
  onOpen: (id: string) => void;
  onNew: () => void;
  onLogin: () => void;
  onDemo: () => void;
}) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(authenticated);
  useEffect(() => {
    let active = true;
    if (authenticated)
      listProjects()
        .then((p) => {
          if (active) setProjects(p);
        })
        .catch((e) => {
          if (active) setError(e.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    return () => {
      active = false;
    };
  }, [authenticated]);
  return (
    <section className="projects-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">UM LUGAR PARA SUAS POSSIBILIDADES</div>
          <h1>
            Meus projetos<span className="title-dot">.</span>
          </h1>
          <p>Cada ideia tem seu espaço. Continue de onde parou.</p>
        </div>
        <button className="button primary" onClick={onNew}>
          <Plus size={17} /> Novo projeto
        </button>
      </div>
      {!authenticated ? (
        <div className="review-empty">
          <Box size={42} strokeWidth={1} />
          <h2>Suas ideias merecem um lugar.</h2>
          <p>Entre na sua conta para guardar seus projetos com segurança.</p>
          <button className="button primary" onClick={onLogin}>
            Entrar na minha conta
            <ArrowUpRight size={16} />
          </button>
          <button className="text-button" onClick={onDemo}>
            Continuar casa de exemplo neste navegador →
          </button>
        </div>
      ) : (
        <>
          <div className="projects-grid">
            {projects.map((p) => (
              <button
                className="project-card"
                key={p.id}
                onClick={() => onOpen(p.id)}
              >
                <div className="project-cover">
                  <Box size={64} strokeWidth={0.8} />
                  <span>
                    {p.isDemo
                      ? "CASA DE EXEMPLO"
                      : p.house
                        ? "PLANTA CONFIRMADA"
                        : "MATERIAIS ENVIADOS"}
                  </span>
                  <ArrowUpRight size={20} />
                </div>
                <div className="project-card-body">
                  <h2>{p.name}</h2>
                  <p>
                    {p.house
                      ? `${p.house.rooms.length} cômodos · ${p.furniture.length} móveis`
                      : `${p.materials.length} materiais`}
                  </p>
                  <small>
                    <Clock3 size={12} />{" "}
                    {new Date(p.updatedAt).toLocaleDateString("pt-BR")}
                  </small>
                </div>
              </button>
            ))}
            <button className="new-project-card" onClick={onNew}>
              <span>
                <Plus size={30} />
              </span>
              <strong>Uma nova possibilidade</strong>
              <small>Criar projeto</small>
            </button>
          </div>
          {loading && <p>Carregando seus projetos…</p>}
          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}
        </>
      )}
    </section>
  );
}
