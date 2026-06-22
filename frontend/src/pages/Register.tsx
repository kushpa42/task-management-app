import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { ApiClientError } from "../api";

export default function RegisterPage() {
  const { register, isLoading } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null); setEmailError(null); setPasswordError(null);

    const trimmedEmail = email.trim();
    let ok = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Enter a valid email address.");
      ok = false;
    }
    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      ok = false;
    }
    if (!ok) return;

    try {
      await register(trimmedEmail, password);
      nav("/tasks", { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 409) setEmailError("That email is already registered.");
        else setError(err.message);
      } else {
        setError("Registration failed. Please try again.");
      }
    }
  }

  return (
    <div className="layout">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Create account</h1>
        {error && <div className="banner-error" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} required
            aria-invalid={!!emailError} />
          {emailError && <div className="field-error">{emailError}</div>}
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)} required
            aria-invalid={!!passwordError} />
          {passwordError && <div className="field-error">{passwordError}</div>}
        </div>
        <button type="submit" disabled={isLoading}>{isLoading ? "Creating…" : "Create account"}</button>
        <div className="switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </form>
    </div>
  );
}
