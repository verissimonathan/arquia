import { useEffect, useRef, useState } from "react";
import { X, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
export function AuthDialog({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result =
        mode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: window.location.origin },
            });
      if (result.error) throw result.error;
      if (!result.data.session) {
        setError(
          "Conta criada. Confira seu e-mail para confirmar o cadastro antes de entrar.",
        );
        setMode("login");
      } else onSuccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog ref={ref} className="auth-dialog" onCancel={onClose}>
      <button
        className="close-button"
        aria-label="Fechar login"
        onClick={onClose}
      >
        <X size={20} />
      </button>
      <div className="brand">
        arquia<span>.</span>
      </div>
      <div className="eyebrow">UM LUGAR PARA SUAS IDEIAS</div>
      <h2>
        {mode === "login"
          ? "Seu projeto espera por você."
          : "Vamos criar seu espaço."}
      </h2>
      <p>
        Entre para salvar seus projetos e continuar em qualquer dispositivo.
      </p>
      <form onSubmit={submit}>
        <label>
          E-mail
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="voce@exemplo.com"
          />
        </label>
        <label>
          Senha
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            placeholder="Pelo menos 8 caracteres"
          />
        </label>
        {error && (
          <div className="notice" role="alert">
            {error}
          </div>
        )}
        <button className="button primary full" disabled={busy}>
          {busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}
          <ArrowRight size={16} />
        </button>
      </form>
      <button
        className="text-button full"
        onClick={() => {
          setMode(mode === "login" ? "register" : "login");
          setError("");
        }}
      >
        {mode === "login"
          ? "Primeira vez? Criar uma conta"
          : "Já tenho uma conta"}
      </button>
      <small className="fineprint">
        Seus projetos e imagens ficam privados na sua conta.
      </small>
    </dialog>
  );
}
