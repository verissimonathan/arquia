import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Layers3,
  Eye,
  Check,
  LogOut,
  Menu,
  X,
  Leaf,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import { referenceProject } from "./domain/reference";
import {
  createTourSnapshot,
  parseProject,
  sameProjectContent,
  type Project,
  type TourSnapshot,
  type House,
  type Interpretation,
} from "./domain/project";
import { HouseScene } from "./scene/LazyHouseScene";
import { EditorPage } from "./features/editor/EditorPage";
import { TourPage } from "./features/tour/TourPage";
import { UploadPage, type IntakeFiles } from "./features/intake/UploadPage";
import { ReviewPage } from "./features/intake/ReviewPage";
import { ProjectsPage } from "./features/projects/ProjectsPage";
import { AuthDialog } from "./features/auth/AuthDialog";
import {
  saveRemoteProject,
  loadProject,
  confirmRemoteTour,
  apiFetch,
} from "./features/projects/project-api";
import { createSaveQueue } from "./features/projects/save-queue";
import { createProjectScope } from "./features/projects/project-scope";
import { prepareUploadFile } from "./features/intake/prepare-upload";
type Page = "home" | "upload" | "review" | "editor" | "tour" | "projects";
export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [project, setProject] = useState(referenceProject);
  const [tour, setTour] = useState<TourSnapshot | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [auth, setAuth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Ainda não salvo");
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [interpretation, setInterpretation] = useState<Interpretation | null>(
    null,
  );
  const [canInterpret, setCanInterpret] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const knownRemote = useRef(false);
  const scope = useRef(createProjectScope(project.id));
  const activeSaves = useRef(0);
  const lastSaved = useRef<Project | null>(null);
  const editVersion = useRef(0);
  const queue = useRef<ReturnType<typeof createSaveQueue> | null>(null);
  const latest = useRef(project);
  latest.current = project;
  const userRef = useRef(user);
  userRef.current = user;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const notify = (text: string) => {
    setMessage(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setMessage(""), 6500);
  };
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setUser(s?.user ?? null);
    });
    fetch("/api/capabilities")
      .then((r) => r.json())
      .then((c) => setCanInterpret(c.interpretation === true))
      .catch(() => {});
    return () => {
      subscription.unsubscribe();
      clearTimeout(toastTimer.current);
    };
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search),
      id = params.get("project");
    if (!user || !id || !params.has("chatgpt")) return;
    openProject(id);
    const result = params.get("chatgpt");
    notify(
      result === "connected"
        ? "ChatGPT conectado. Selecione um modelo para interpretar a planta."
        : result === "cancelled"
          ? "Conexão cancelada. Seus materiais continuam salvos."
          : "A conexão precisa de permissão para usar seu plano ChatGPT.",
    );
    window.history.replaceState({}, "", window.location.pathname);
  }, [user?.id]);
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  function resetProject(
    p: Project,
    remote = false,
    snapshot: TourSnapshot | null = null,
  ) {
    scope.current.reset(p.id);
    activeSaves.current = 0;
    setSaving(false);
    knownRemote.current = remote;
    lastSaved.current = remote ? structuredClone(p) : null;
    queue.current = null;
    editVersion.current = 0;
    setProject(p);
    setTour(snapshot);
    setDirty(false);
    setInterpretation(null);
    setSaveStatus(
      remote
        ? "Salvo na sua conta"
        : p.isDemo
          ? "Casa de exemplo"
          : "Ainda não salvo",
    );
  }
  function change(p: Project) {
    editVersion.current++;
    setDirty(true);
    setProject(p);
    setSaveStatus("Alterações não salvas");
  }
  async function persist(p: Project = latest.current): Promise<Project> {
    const ticket = scope.current.capture();
    if (lastSaved.current && sameProjectContent(p, lastSaved.current))
      return lastSaved.current;
    if (!queue.current) {
      let remote = knownRemote.current;
      const ownerId = userRef.current?.id ?? null;
      queue.current = createSaveQueue(async (draft, expected) => {
        if ((userRef.current?.id ?? null) !== ownerId)
          throw new Error("A conta mudou. Reabra seu projeto para continuar.");
        if (ownerId) {
          const result = await saveRemoteProject(draft, remote ? expected : -1);
          remote = true;
          return result;
        }
        if (!draft.isDemo) throw new Error("Entre na sua conta para salvar.");
        const result = { ...draft, revision: expected + 1 };
        localStorage.setItem("arquia-demo-project", JSON.stringify(result));
        return result;
      });
    }
    const activeQueue = queue.current;
    const version = editVersion.current;
    activeSaves.current++;
    setSaving(true);
    setSaveStatus("Salvando…");
    try {
      const { value: saved } = await scope.current.run(
        () => activeQueue.save(p),
        (saved) => {
          lastSaved.current = structuredClone(saved);
          knownRemote.current = !!userRef.current;
          setProject((current) => ({
            ...current,
            revision: saved.revision,
            updatedAt: saved.updatedAt,
          }));
          if (version === editVersion.current) {
            setDirty(false);
            setSaveStatus(
              userRef.current
                ? "Salvo na sua conta"
                : "Exemplo salvo neste navegador",
            );
          }
        },
      );
      return saved;
    } catch (e) {
      if (scope.current.isCurrent(ticket))
        setSaveStatus(
          e instanceof Error && e.message.includes("CONFLICT")
            ? "Conflito de versão"
            : "Erro ao salvar",
        );
      throw e;
    } finally {
      if (scope.current.isCurrent(ticket)) {
        activeSaves.current--;
        setSaving(activeSaves.current > 0);
      }
    }
  }
  useEffect(() => {
    if (!dirty || page !== "editor" || saveStatus === "Conflito de versão")
      return;
    const t = setTimeout(() => {
      persist().catch((e) => notify(e.message));
    }, 1000);
    return () => clearTimeout(t);
  }, [project.furniture, dirty, page]);
  async function demo(continueSaved = false) {
    if (busy || saving) return;
    if (dirty) {
      try {
        await persist();
      } catch (e) {
        notify((e as Error).message);
        return;
      }
    }
    try {
      const saved = continueSaved
        ? localStorage.getItem("arquia-demo-project")
        : null;
      const p = saved ? parseProject(JSON.parse(saved)) : referenceProject();
      if (!p.isDemo) throw Error("Dados inválidos");
      let t: TourSnapshot | null = null;
      if (saved) {
        const raw = localStorage.getItem("arquia-demo-tour");
        if (raw) {
          const parsed = JSON.parse(raw) as TourSnapshot;
          if (parsed.projectId === p.id) t = parsed;
        }
      }
      resetProject(p, false, t);
      if (saved) lastSaved.current = structuredClone(p);
      setPage(continueSaved ? "editor" : "review");
    } catch {
      resetProject(referenceProject());
      setPage("review");
    }
  }
  async function newProject() {
    if (dirty) {
      try {
        await persist();
      } catch (e) {
        notify((e as Error).message);
        return;
      }
    }
    setPage("upload");
    setMobileMenu(false);
  }
  async function submitFiles(files: IntakeFiles, name: string) {
    if (!user) {
      setAuth(true);
      return;
    }
    setBusy(true);
    try {
      let p: Project = {
        id: crypto.randomUUID(),
        name,
        revision: 0,
        house: null,
        materials: [],
        furniture: [],
        latestTourId: null,
        isDemo: false,
        updatedAt: new Date().toISOString(),
      };
      p = await saveRemoteProject(p, -1);
      resetProject(p, true);
      const all = [
        { file: files.plan, kind: "plan", roomName: "" },
        ...files.photos.map((v) => ({ ...v, kind: "photo" })),
      ];
      for (const material of all) {
        const body = new FormData();
        body.append("kind", material.kind);
        body.append("roomName", material.roomName);
        body.append("file", await prepareUploadFile(material.file));
        const data = await apiFetch(`/projects/${p.id}/materials`, {
          method: "POST",
          body,
        });
        p = parseProject(data.project);
        setProject(p);
      }
      resetProject(p, true);
      setPage("review");
      notify("Materiais salvos na sua conta.");
    } catch (e) {
      notify(
        e instanceof Error
          ? e.message
          : "Falha no envio. Os materiais já enviados continuam salvos.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function confirmHouse(house: House) {
    setBusy(true);
    try {
      const p = { ...project, house };
      const saved = await persist(p);
      setProject(saved);
      setPage("editor");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function generateTour() {
    if (!project.house) return;
    setBusy(true);
    try {
      const saved = await persist();
      const snapshot = user
        ? await confirmRemoteTour(saved)
        : createTourSnapshot(saved);
      if (!user)
        localStorage.setItem("arquia-demo-tour", JSON.stringify(snapshot));
      setTour(snapshot);
      setPage("tour");
      notify("Sua casa está pronta para explorar.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function openProject(id: string) {
    setBusy(true);
    try {
      const data = await loadProject(id);
      resetProject(data.project, true, data.tour);
      setPage(data.project.house ? "editor" : "review");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveCopy() {
    setBusy(true);
    try {
      const p = {
        ...latest.current,
        id: crypto.randomUUID(),
        name: latest.current.name.slice(0, 100) + " — cópia",
        revision: 0,
        latestTourId: null,
      };
      resetProject(p);
      const saved = await persist(p);
      resetProject(saved, !!user);
      setPage("editor");
      notify("Cópia salva com suas alterações.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function interpret(model: string, ceilingHeight: number) {
    const ticket = scope.current.capture();
    setBusy(true);
    try {
      const saved = await persist({
        ...project,
        interpretationInputs: { model, ceilingHeight },
      });
      await scope.current.run(
        () =>
          apiFetch(`/projects/${saved.id}/interpret`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model, ceilingHeight }),
          }),
        (result) => {
          if (lastSaved.current?.revision !== saved.revision) return;
          setInterpretation(result.interpretation);
          notify("Leitura concluída. Confira as medidas.");
        },
      );
    } catch (e) {
      if (scope.current.isCurrent(ticket)) notify((e as Error).message);
    } finally {
      if (scope.current.isCurrent(ticket)) setBusy(false);
    }
  }
  async function logout() {
    if (dirty) {
      try {
        await persist();
      } catch (e) {
        notify(
          "Não foi possível salvar antes de sair: " + (e as Error).message,
        );
        return;
      }
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      notify(error.message);
      return;
    }
    resetProject(referenceProject());
    setPage("home");
  }
  const nav = (target: Page) => {
    if (busy) return;
    if (dirty && target !== "editor" && target !== "tour") {
      persist()
        .then(() => setPage(target))
        .catch((e) => notify(e.message));
      return;
    }
    setPage(target);
    setMobileMenu(false);
  };
  const active =
    page === "upload"
      ? 1
      : page === "review"
        ? 2
        : page === "editor" || page === "tour"
          ? 3
          : 0;
  return (
    <>
      <header className="site-header">
        <button
          className="brand"
          aria-label="Arquia início"
          onClick={() => nav("home")}
        >
          arquia<span>.</span>
        </button>
        <nav className={"main-nav " + (mobileMenu ? "open" : "")}>
          <button
            className={page === "home" ? "active" : ""}
            onClick={() => nav("home")}
          >
            Início
          </button>
          <button
            className={page === "projects" ? "active" : ""}
            onClick={() => nav("projects")}
          >
            Meus projetos
          </button>
          <button onClick={() => demo(true)}>
            Explorar exemplo <ArrowUpRight size={13} />
          </button>
        </nav>
        <div className="header-right">
          <span className="beta-badge">ESPAÇOS PARA IMAGINAR</span>
          {user ? (
            <>
              <span className="account-label">{user.email?.split("@")[0]}</span>
              <button
                className="icon-button"
                aria-label="Sair da conta"
                onClick={logout}
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <button
              className="button small outline"
              onClick={() => setAuth(true)}
            >
              Entrar <ArrowUpRight size={14} />
            </button>
          )}
          <button
            className="menu-button"
            aria-label="Abrir menu"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            {mobileMenu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>
      {active > 0 && (
        <div className="steps-bar">
          {[
            { n: 1, text: "Sua casa" },
            { n: 2, text: "Conferência" },
            { n: 3, text: "Explore e decore" },
          ].map((s) => (
            <div
              className={
                "step " +
                (active === s.n ? "active" : active > s.n ? "done" : "")
              }
              key={s.n}
            >
              <span>
                {active > s.n ? (
                  <Check size={12} />
                ) : (
                  String(s.n).padStart(2, "0")
                )}
              </span>
              {s.text}
              {s.n < 3 && <i />}
            </div>
          ))}
          <span className="steps-note">
            {project.isDemo
              ? "Modo de demonstração"
              : "Seu projeto, em cada detalhe"}
          </span>
        </div>
      )}
      <main className={page === "home" ? "home-main" : "app-main"}>
        {page === "home" && (
          <Home
            onNew={newProject}
            onDemo={() => demo()}
            project={referenceHero}
          />
        )}{" "}
        {page === "upload" && (
          <UploadPage
            onSubmit={submitFiles}
            onDemo={() => demo()}
            busy={busy}
            authenticated={!!user}
          />
        )}
        {page === "review" && (
          <ReviewPage
            key={project.id + String(!!interpretation?.house)}
            project={project}
            interpretation={interpretation}
            onConfirm={confirmHouse}
            onBack={() => setPage("upload")}
            onInterpret={interpret}
            busy={busy}
            canInterpret={canInterpret}
          />
        )}
        {page === "editor" && project.house && (
          <EditorPage
            project={project}
            onChange={change}
            onSave={() => {
              persist()
                .then(() =>
                  notify(
                    user
                      ? "Projeto salvo na sua conta."
                      : "Casa de exemplo salva neste navegador.",
                  ),
                )
                .catch((e) => notify(e.message));
            }}
            onTour={generateTour}
            saving={saving || busy}
            saveStatus={saveStatus}
            notify={notify}
            hasTour={!!tour}
            tourStale={dirty || tour?.sourceRevision !== project.revision}
            onOpenTour={() => setPage("tour")}
            onSaveCopy={saveCopy}
            onReload={() => openProject(project.id)}
          />
        )}
        {page === "tour" && tour && (
          <TourPage
            tour={tour}
            stale={dirty || tour.sourceRevision !== project.revision}
            onBack={() => setPage("editor")}
          />
        )}
        {page === "projects" && (
          <ProjectsPage
            authenticated={!!user}
            onOpen={openProject}
            onNew={newProject}
            onLogin={() => setAuth(true)}
            onDemo={() => demo(true)}
          />
        )}
      </main>
      <footer className="site-footer">
        <span className="brand small-brand">
          arquia<span>.</span>
        </span>
        <span>Uma nova forma de imaginar o seu lar.</span>
        <span>
          Feito para ideias que ganham espaço <Leaf size={13} />
        </span>
      </footer>
      {auth && (
        <AuthDialog
          onClose={() => setAuth(false)}
          onSuccess={() => {
            setAuth(false);
            queue.current = null;
            lastSaved.current = null;
            scope.current.reset(project.id);
            notify("Você entrou. Seus projetos podem ser salvos na sua conta.");
          }}
        />
      )}
      {message && (
        <div className="toast" role="status">
          <Check size={16} />
          {message}
          <button onClick={() => setMessage("")} aria-label="Fechar aviso">
            <X size={14} />
          </button>
        </div>
      )}
      {busy && (
        <div className="busy-indicator" role="status">
          Preparando seu projeto…
        </div>
      )}
    </>
  );
}
const referenceHero = referenceProject();
function Home({
  onNew,
  onDemo,
  project,
}: {
  onNew: () => void;
  onDemo: () => void;
  project: Project;
}) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="live-dot" /> DA PLANTA À SUA PRÓXIMA POSSIBILIDADE
          </div>
          <h1>
            Antes de mudar,
            <br />
            imagine <em>morar.</em>
          </h1>
          <p>
            Sua casa tem histórias que ainda não aconteceram.
            <br />
            Transforme plantas e fotos em um espaço 3D para
            <br className="desktop-break" /> explorar, decorar e chamar de seu.
          </p>
          <div className="hero-actions">
            <button className="button primary" onClick={onNew}>
              Criar meu projeto <ArrowRight size={17} />
            </button>
            <button className="text-button" onClick={onDemo}>
              Conhecer por dentro <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="hero-proof">
            <span>
              <Check size={14} /> Sem saber modelar
            </span>
            <span>
              <Check size={14} /> Do seu jeito
            </span>
            <span>
              <Check size={14} /> Na escala da vida real
            </span>
          </div>
        </div>
        <div className="hero-scene">
          <div className="hero-scene-note">
            <span className="live-dot" /> UMA IDEIA QUE GANHOU FORMA
          </div>
          <HouseScene
            house={project.house!}
            items={project.furniture}
            mode="editor"
          />
          <div className="hero-home-label">
            <span className="mini-label-icon">
              <Box size={20} />
            </span>
            <div>
              <strong>Casa Jardim</strong>
              <small>68 m² de possibilidades · exemplo interativo</small>
            </div>
            <button aria-label="Explorar Casa Jardim" onClick={onDemo}>
              <ArrowUpRight size={20} />
            </button>
          </div>
          <span className="hero-orbit-note">
            Arraste a maquete para explorar ↗
          </span>
        </div>
      </section>
      <section className="how-section">
        <div className="how-heading">
          <span className="eyebrow">SIMPLES COMO SE SENTIR EM CASA</span>
          <h2>Do primeiro traço ao próximo passo.</h2>
        </div>
        <div className="how-grid">
          {[
            {
              icon: Layers3,
              n: "01",
              title: "Mostre seu espaço",
              text: "Envie uma planta com medidas e fotos dos ambientes.",
            },
            {
              icon: Box,
              n: "02",
              title: "Dê lugar às ideias",
              text: "Confira a casa, escolha os móveis e organize cada cômodo.",
            },
            {
              icon: Eye,
              n: "03",
              title: "Entre e imagine",
              text: "Confirme seu projeto e explore tudo como se estivesse lá.",
            },
          ].map((v) => (
            <div className="how-card" key={v.n}>
              <span className="how-icon">
                <v.icon size={23} strokeWidth={1.3} />
              </span>
              <span className="how-number">{v.n}</span>
              <h3>{v.title}</h3>
              <p>{v.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
