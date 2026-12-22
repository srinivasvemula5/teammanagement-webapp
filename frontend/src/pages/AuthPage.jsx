import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      if (isRegister) await register(form.fullName, form.email, form.password, form.confirmPassword);
      else await login(form.email, form.password);
      navigate("/");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand auth-brand"><span className="brand-mark">T</span><span>TeamFlow</span></div>
        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">{isRegister ? "Start organizing work with your team." : "Sign in to continue to TeamFlow."}</p>
        {error && <div className="alert error">{error}</div>}
        {isRegister && <label>Full name<input name="fullName" value={form.fullName} onChange={change} required /></label>}
        <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
        <label>Password<input name="password" type="password" value={form.password} onChange={change} required /></label>
        {isRegister && <label>Confirm password<input name="confirmPassword" type="password" value={form.confirmPassword} onChange={change} required /></label>}
        <button className="primary-button" disabled={busy}>{busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"}</button>
        <p className="auth-switch">{isRegister ? "Already have an account?" : "New to TeamFlow?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create account"}</Link></p>
      </form>
    </div>
  );
}
