import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./AuthContext";
import LoginPage from "./pages/Login";
import RegisterPage from "./pages/Register";
import TasksPage from "./pages/Tasks";

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/tasks" replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/tasks" replace /> : <RegisterPage />} />
      <Route path="/tasks" element={user ? <TasksPage /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={user ? "/tasks" : "/login"} replace />} />
    </Routes>
  );
}
