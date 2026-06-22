import { useEffect, useState, type FormEvent } from "react";
import type { Priority, Task } from "../types";

export interface TaskFormValues {
  title: string;
  description: string;
  dueDate: string;
  priority: Priority;
  completed: boolean;
}

interface Props {
  initial?: Task | null;
  onCancel: () => void;
  onSubmit: (values: TaskFormValues) => Promise<void>;
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60_000);
  return local.toISOString().slice(0, 10);
}

export default function TaskFormModal({ initial, onCancel, onSubmit }: Props) {
  const editing = !!initial;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [dueDate, setDueDate] = useState(toDateInputValue(initial?.dueDate ?? null));
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "medium");
  const [completed, setCompleted] = useState(initial?.completed ?? false);
  const [submitting, setSubmitting] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [dueDateError, setDueDateError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTitleError(null); setDueDateError(null); setFormError(null);
    const trimmedTitle = title.trim();
    let ok = true;
    if (trimmedTitle.length === 0) { setTitleError("Title is required."); ok = false; }
    else if (trimmedTitle.length > 200) { setTitleError("Title is too long (max 200)."); ok = false; }
    if (dueDate) {
      const d = new Date(dueDate);
      if (Number.isNaN(d.getTime())) { setDueDateError("Invalid date."); ok = false; }
    }
    if (!ok) return;

    setSubmitting(true);
    try {
      await onSubmit({ title: trimmedTitle, description: description.trim(), dueDate, priority, completed });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save task.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => {
      if (e.target === e.currentTarget) onCancel();
    }}>
      <form className="modal" onSubmit={handleSubmit} noValidate>
        <h2>{editing ? "Edit task" : "New task"}</h2>
        {formError && <div className="banner-error" role="alert">{formError}</div>}
        <div className="field">
          <label htmlFor="title">Title</label>
          <input id="title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
            aria-invalid={!!titleError} maxLength={200} />
          {titleError && <div className="field-error">{titleError}</div>}
        </div>
        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)}
            maxLength={2000} />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="dueDate">Due date</label>
            <input id="dueDate" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
              aria-invalid={!!dueDateError} />
            {dueDateError && <div className="field-error">{dueDateError}</div>}
          </div>
          <div className="field">
            <label htmlFor="priority">Priority</label>
            <select id="priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>
        {editing && (
          <div className="field">
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={completed} onChange={(e) => setCompleted(e.target.checked)}
                style={{ width: 18, height: 18 }} />
              <span>Completed</span>
            </label>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onCancel} disabled={submitting}>Cancel</button>
          <button type="submit" disabled={submitting}>
            {submitting ? "Saving…" : editing ? "Save" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
