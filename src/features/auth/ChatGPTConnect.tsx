import { useEffect, useState } from "react";
import { Check, Link2, Unplug } from "lucide-react";
import { apiFetch } from "../projects/project-api";
export function ChatGPTConnect({
  projectId,
  onModelSelected,
}: {
  projectId: string;
  onModelSelected: (id: string) => void;
}) {
  const [connected, setConnected] = useState(false);
  const [email, setEmail] = useState("");
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);
  const [model, setModel] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    apiFetch("/chatgpt/status")
      .then(async (status) => {
        if (!active) return;
        setConnected(status.connected);
        setEmail(status.email ?? "");
        if (status.connected) {
          const result = await apiFetch("/chatgpt/models");
          if (active) setModels(result.models);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [projectId]);
  async function connect() {
    setBusy(true);
    setError("");
    try {
      const data = await apiFetch("/chatgpt/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      window.location.assign(data.url);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  async function disconnect() {
    setBusy(true);
    try {
      const result = await apiFetch("/chatgpt/disconnect", { method: "POST" });
      setConnected(false);
      setModel("");
      onModelSelected("");
      setModels([]);
      if (!result.revoked)
        setError(
          "Desconectado neste dispositivo. Não foi possível confirmar a revogação remota; você também pode remover o acesso nas configurações do ChatGPT.",
        );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="chatgpt-connect">
      <div className="selected-title">
        {connected ? <Check size={16} /> : <Link2 size={16} />}
        <strong>
          {connected ? "ChatGPT conectado" : "Use seu plano ChatGPT"}
        </strong>
      </div>
      {connected ? (
        <>
          <p>{email}</p>
          <label>
            Modelo para interpretar a planta
            <select
              aria-label="Modelo ChatGPT"
              value={model}
              onChange={(e) => {
                setModel(e.target.value);
                onModelSelected(e.target.value);
              }}
            >
              <option value="">Selecione um modelo</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <button className="text-button" disabled={busy} onClick={disconnect}>
            <Unplug size={12} /> Desconectar ChatGPT
          </button>
        </>
      ) : (
        <>
          <p>
            Autorize o Arquia no ChatGPT. A leitura das imagens usa os limites
            do seu plano, conforme a disponibilidade da conta.
          </p>
          <button className="button outline" disabled={busy} onClick={connect}>
            {busy ? "Abrindo conexão…" : "Continue with ChatGPT"}
            <Link2 size={14} />
          </button>
        </>
      )}
      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}
      <small>
        Conexão do piloto local. Seus tokens ficam protegidos no servidor deste
        dispositivo.
      </small>
    </div>
  );
}
