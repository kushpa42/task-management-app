import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { api, ApiClientError } from "../api";
import TaskFormModal, { type TaskFormValues } from "../components/TaskFormModal";
import TaskRow from "../components/TaskRow";
import type { Priority, Task, TaskFilters } from "../types";

function buildPatch(values: TaskFormValues, prev: Task): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (values.title !== prev.title) patch.title = values.title;

  const newDesc = values.description.length === 0 ? null : values.description;
  if (newDesc !== prev.description) {
    if (newDesc === null) patch.clearDescription = true;
    else patch.description = newDesc;
  }

  const prevDueIso = prev.dueDate;
  const newDue = values.dueDate || null;
  const prevDueDay = prevDueIso ? new Date(prevDueIso).toISOString().slice(0, 10) : null;
  if (newDue !== prevDueDay) {
    if (newDue === null) patch.clearDueDate = true;
    else patch.dueDate = new Date(`${newDue}T00:00:00Z`).toISOString();
  }

  if (values.priority !== prev.priority) patch.priority = values.priority;
  if (values.completed !== prev.completed) patch.completed = values.completed;
  return patch;
}

export default function TasksPage() {
  const { user, logout } = useAuth();
  const [filters, setFilters] = useState<TaskFilters>({ status: "all", priority: "", sort: "createdAt" });
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Task | null | "new">(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Task | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTasks(await api.listTasks(filters));
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        logout();
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [filters, logout]);

  useEffect(() => { void load(); }, [load]);

  async function handleCreate(values: TaskFormValues) {
    const created = await api.createTask({
      title: values.title,
      description: values.description || undefined,
      dueDate: values.dueDate ? new Date(`${values.dueDate}T00:00:00Z`).toISOString() : null,
      priority: values.priority,
    });
    setTasks((curr) => (curr ? [created, ...curr] : [created]));
    setEditing(null);
  }

  async function handleEdit(values: TaskFormValues) {
    if (!editing || editing === "new") return;
    const patch = buildPatch(values, editing);
    if (Object.keys(patch).length === 0) { setEditing(null); return; }
    const updated = await api.updateTask(editing.id, patch);
    setTasks((curr) => curr?.map((t) => (t.id === updated.id ? updated : t)) ?? null);
    setEditing(null);
  }

  async function handleToggle(task: Task) {
    setBusyId(task.id);
    try {
      const updated = await api.updateTask(task.id, { completed: !task.completed });
      setTasks((curr) => curr?.map((t) => (t.id === updated.id ? updated : t)) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task.");
    } finally {
      setBusyId(null);
    }
  }

  async function performDelete(task: Task) {
    setBusyId(task.id);
    try {
      await api.deleteTask(task.id);
      setTasks((curr) => curr?.filter((t) => t.id !== task.id) ?? null);
      setConfirmDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="layout">
      <header className="app-header">
        <h1>Your tasks</h1>
        <div>
          <span className="who">{user?.email}</span>
          <button className="secondary" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="toolbar">
        <div className="field">
          <label htmlFor="filter-status">Status</label>
          <select id="filter-status" value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as TaskFilters["status"] }))}>
            <option value="all">All</option>
            <option value="open">Open</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-priority">Priority</label>
          <select id="filter-priority" value={filters.priority}
            onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value as Priority | "" }))}>
            <option value="">Any</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-sort">Sort</label>
          <select id="filter-sort" value={filters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as TaskFilters["sort"] }))}>
            <option value="createdAt">Newest</option>
            <option value="dueDate">Due date</option>
          </select>
        </div>
        <div className="grow" />
        <button onClick={() => setEditing("new")}>+ New task</button>
      </div>

      {error && <div className="banner-error" role="alert">{error}</div>}

      {loading && tasks === null && <div className="empty">Loading…</div>}
      {!loading && tasks !== null && tasks.length === 0 && (
        <div className="empty">No tasks yet. Click "+ New task" to add one.</div>
      )}

      <div className="task-list">
        {tasks?.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            onToggle={handleToggle}
            onEdit={(task) => setEditing(task)}
            onDelete={(task) => setConfirmDelete(task)}
            busy={busyId === t.id}
          />
        ))}
      </div>

      {editing !== null && (
        <TaskFormModal
          initial={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSubmit={editing === "new" ? handleCreate : handleEdit}
        />
      )}

      {confirmDelete && (
        <div className="modal-backdrop" role="dialog" aria-modal="true"
             onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmDelete(null); }}>
          <div className="modal">
            <h2>Delete task?</h2>
            <p style={{ color: "var(--muted)", marginTop: 0 }}>
              "{confirmDelete.title}" will be deleted. This can't be undone.
            </p>
            <div className="modal-actions">
              <button className="secondary" onClick={() => setConfirmDelete(null)}
                disabled={busyId === confirmDelete.id}>Cancel</button>
              <button className="danger" onClick={() => performDelete(confirmDelete)}
                disabled={busyId === confirmDelete.id}>
                {busyId === confirmDelete.id ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
