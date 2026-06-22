import type { ApiError, AuthResponse, Priority, Task, TaskFilters } from "./types";

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "http://localhost:5095";
const TOKEN_KEY = "todo.token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(t: string | null) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiClientError extends Error {
  status: number;
  body: ApiError | null;
  constructor(status: number, message: string, body: ApiError | null) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  expectBody = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const resp = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!resp.ok) {
    let body: ApiError | null = null;
    try {
      body = (await resp.json()) as ApiError;
    } catch {
      // ignore
    }
    const message = body?.error
      ?? (resp.status === 401 ? "Not authenticated."
        : resp.status === 404 ? "Not found."
        : `Request failed (${resp.status}).`);
    throw new ApiClientError(resp.status, message, body);
  }
  if (!expectBody || resp.status === 204) return undefined as T;
  return (await resp.json()) as T;
}

export const api = {
  register: (email: string, password: string) =>
    request<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify({ email, password }) }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),

  listTasks: (filters: TaskFilters) => {
    const qs = new URLSearchParams();
    if (filters.status !== "all") qs.set("status", filters.status);
    if (filters.priority) qs.set("priority", filters.priority);
    qs.set("sort", filters.sort);
    return request<Task[]>(`/tasks?${qs.toString()}`);
  },

  createTask: (input: {
    title: string;
    description?: string;
    dueDate?: string | null;
    priority?: Priority;
  }) => request<Task>("/tasks", { method: "POST", body: JSON.stringify(input) }),

  updateTask: (id: string, patch: Record<string, unknown>) =>
    request<Task>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),

  deleteTask: (id: string) =>
    request<void>(`/tasks/${id}`, { method: "DELETE" }, false),
};
