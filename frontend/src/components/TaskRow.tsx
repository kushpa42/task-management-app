import type { Task } from "../types";

interface Props {
  task: Task;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  busy?: boolean;
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function isOverdue(task: Task): boolean {
  if (task.completed || !task.dueDate) return false;
  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return due < startOfToday;
}

export default function TaskRow({ task, onToggle, onEdit, onDelete, busy }: Props) {
  const due = formatDate(task.dueDate);
  const overdue = isOverdue(task);
  return (
    <div className={`task${task.completed ? " done" : ""}`}>
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task)}
        disabled={busy}
        aria-label={task.completed ? "Mark as not done" : "Mark as done"}
      />
      <div className="task-body">
        <div className="task-title">{task.title}</div>
        <div className="task-meta">
          <span className={`badge ${task.priority}`}>{task.priority}</span>
          {due && <span className={`badge${overdue ? " overdue" : ""}`}>Due {due}{overdue ? " (overdue)" : ""}</span>}
        </div>
        {task.description && <div className="task-desc">{task.description}</div>}
      </div>
      <div className="actions">
        <button className="ghost" onClick={() => onEdit(task)} disabled={busy} aria-label="Edit">Edit</button>
        <button className="ghost" onClick={() => onDelete(task)} disabled={busy} aria-label="Delete">Delete</button>
      </div>
    </div>
  );
}
