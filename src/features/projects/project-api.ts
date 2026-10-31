import { supabase } from "../../lib/supabase";
import {
  parseProject,
  type Project,
  type TourSnapshot,
} from "../../domain/project";
export async function saveRemoteProject(
  project: Project,
  expected: number,
): Promise<Project> {
  const { data, error } = await supabase.rpc("save_project", {
    p_id: project.id,
    p_expected: expected,
    p_data: project,
  });
  if (error) {
    if (error.code === "40001" || error.code === "23505")
      throw new Error(
        "CONFLICT: este projeto mudou em outra aba. Reabra a versão salva ou salve uma cópia.",
      );
    throw new Error(error.message);
  }
  return parseProject(data);
}
export async function listProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("data")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data.map((row) => parseProject(row.data));
}
export async function loadProject(
  id: string,
): Promise<{ project: Project; tour: TourSnapshot | null }> {
  const { data, error } = await supabase
    .from("projects")
    .select("data")
    .eq("id", id)
    .single();
  if (error) throw error;
  const { data: tours, error: tourError } = await supabase
    .from("tours")
    .select("snapshot")
    .eq("project_id", id)
    .order("created_at", { ascending: false })
    .limit(1);
  if (tourError) throw tourError;
  return { project: parseProject(data.data), tour: tours[0]?.snapshot ?? null };
}
export async function confirmRemoteTour(
  project: Project,
): Promise<TourSnapshot> {
  const { data, error } = await supabase.rpc("confirm_tour", {
    p_project: project.id,
    p_expected: project.revision,
  });
  if (error) throw new Error(error.message);
  return data as TourSnapshot;
}
export async function apiFetch(path: string, options: RequestInit = {}) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Entre na sua conta para continuar.");
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${session.access_token}`);
  const response = await fetch(`/api${path}`, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Não foi possível concluir.");
  return data;
}
