import { useEffect, useState } from "react";
import {
  Upload,
  ImagePlus,
  FileImage,
  ArrowRight,
  X,
  ShieldCheck,
  Check,
  Box,
} from "lucide-react";
export type IntakeFiles = {
  plan: File;
  photos: { file: File; roomName: string }[];
};
function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return <img src={url} alt={file.name} />;
}
export function UploadPage({
  onSubmit,
  onDemo,
  busy,
  authenticated,
}: {
  onSubmit: (files: IntakeFiles, name: string) => void;
  onDemo: () => void;
  busy: boolean;
  authenticated: boolean;
}) {
  const [plan, setPlan] = useState<File | null>(null);
  const [photos, setPhotos] = useState<{ file: File; roomName: string }[]>([]);
  const [name, setName] = useState("Minha casa");
  const [error, setError] = useState("");
  function accept(files: File[], kind: "plan" | "photo") {
    setError("");
    if (
      files.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 15 * 1024 * 1024,
      )
    ) {
      setError("Envie JPG, PNG ou WebP de até 15 MB cada.");
      return;
    }
    if (kind === "plan") {
      if (files.length) setPlan(files[0]);
    } else {
      if (photos.length + files.length > 12) {
        setError("Você pode adicionar até 12 fotos.");
        return;
      }
      setPhotos((p) => [
        ...p,
        ...files.map((file) => ({ file, roomName: "" })),
      ]);
    }
  }
  function submit() {
    if (!plan || !photos.length) {
      setError("Adicione uma planta com medidas e pelo menos uma foto.");
      return;
    }
    if (photos.some((p) => !p.roomName.trim())) {
      setError("Identifique o cômodo de cada foto.");
      return;
    }
    if (
      plan.size + photos.reduce((a, p) => a + p.file.size, 0) >
      60 * 1024 * 1024
    ) {
      setError("O conjunto de imagens deve ter até 60 MB.");
      return;
    }
    onSubmit({ plan, photos }, name);
  }
  return (
    <section className="intake-page">
      <div className="eyebrow">01 / OS PRIMEIROS TRAÇOS</div>
      <h1>
        Vamos conhecer sua casa<span className="title-dot">.</span>
      </h1>
      <p className="page-description">
        Uma planta conta as medidas. As fotos contam a história.
        <br />
        Juntas, elas dão forma ao seu próximo projeto.
      </p>
      <label className="project-name">
        Nome do projeto
        <input
          maxLength={120}
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Minha casa nova"
        />
      </label>
      <div className="upload-grid">
        <div className="upload-card">
          <div className="upload-card-head">
            <span>01</span>
            <div>
              <h2>A planta da sua casa</h2>
              <p>Um desenho à mão também funciona.</p>
            </div>
            <FileImage size={22} />
          </div>
          <label
            className={"drop-zone " + (plan ? "has-file" : "")}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!busy) accept([...e.dataTransfer.files], "plan");
            }}
          >
            {plan ? (
              <>
                <Preview file={plan} />
                <strong>{plan.name}</strong>
                <span>Toque para substituir</span>
              </>
            ) : (
              <>
                <div className="upload-icon">
                  <Upload size={26} />
                </div>
                <strong>Arraste sua planta até aqui</strong>
                <span>ou escolha um arquivo no seu dispositivo</span>
                <span className="fake-button">
                  Escolher planta <ArrowRight size={14} />
                </span>
                <small>JPG, PNG ou WebP · até 15 MB</small>
              </>
            )}
            <input
              aria-label="Enviar planta"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => accept([...(e.target.files ?? [])], "plan")}
            />
          </label>
          <div className="upload-note">
            <Check size={14} /> Inclua as medidas das paredes e aberturas.
          </div>
        </div>
        <div className="upload-card">
          <div className="upload-card-head">
            <span>02</span>
            <div>
              <h2>Fotos dos ambientes</h2>
              <p>Mostre sua casa por diferentes ângulos.</p>
            </div>
            <ImagePlus size={22} />
          </div>
          <label
            className="drop-zone compact"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!busy) accept([...e.dataTransfer.files], "photo");
            }}
          >
            <div className="upload-icon">
              <ImagePlus size={26} />
            </div>
            <strong>Adicione fotos da casa</strong>
            <span>Portas, janelas, pisos e acabamentos</span>
            <span className="fake-button">
              Escolher fotos <PlusIcon />
            </span>
            <input
              aria-label="Enviar fotos dos ambientes"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => accept([...(e.target.files ?? [])], "photo")}
            />
          </label>
          <div className="photo-list">
            {photos.map((p, i) => (
              <div className="photo-row" key={i}>
                <Preview file={p.file} />
                <label>
                  <span>{p.file.name}</span>
                  <input
                    aria-label={"Cômodo da foto " + (i + 1)}
                    placeholder="Qual cômodo? Ex.: sala"
                    value={p.roomName}
                    onChange={(e) =>
                      setPhotos((old) =>
                        old.map((v, j) =>
                          j === i ? { ...v, roomName: e.target.value } : v,
                        ),
                      )
                    }
                  />
                </label>
                <button
                  aria-label={"Remover foto " + (i + 1)}
                  onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                >
                  <X size={15} />
                </button>
              </div>
            ))}
          </div>
          <div className="upload-note">
            <Check size={14} /> Até 12 fotos. Identifique o cômodo de cada uma.
          </div>
        </div>
      </div>
      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}
      <div className="intake-footer">
        <span>
          <ShieldCheck size={17} /> Suas imagens são privadas e vinculadas à sua
          conta.
        </span>
        <button
          className="button primary"
          disabled={busy || !name.trim()}
          onClick={submit}
        >
          {busy
            ? "Salvando materiais…"
            : authenticated
              ? "Salvar materiais e continuar"
              : "Entrar para continuar"}
          <ArrowRight size={17} />
        </button>
      </div>
      <button className="demo-link" onClick={onDemo}>
        <Box size={16} /> Só quer conhecer? Explore uma casa de exemplo →
      </button>
    </section>
  );
}
function PlusIcon() {
  return <span style={{ fontSize: 19 }}>+</span>;
}
