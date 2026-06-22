export type Priority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: Priority;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  userId: string;
  email: string;
}

export interface ApiError {
  error: string;
  details?: Record<string, string[]>;
}

export interface TaskFilters {
  status: "all" | "open" | "done";
  priority: Priority | "";
  sort: "createdAt" | "dueDate";
}
