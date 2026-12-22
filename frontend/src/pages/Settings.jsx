import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function Settings() {
  const { user,setUser } = useAuth();
  const [fullName,setFullName] = useState(user?.full_name || "");
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const submit = async (event) => {
    event.preventDefault(); setMessage(""); setError("");
    try {
      const data = await api.patch(`/users/${user.id}`,{fullName});
      setUser(data); setMessage("Profile updated successfully.");
    } catch (err) { setError(err.message); }
  };
  return (
    <div>
      <div className="page-heading"><div><p className="eyebrow">Account</p><h1>Settings</h1></div></div>
      <form className="panel settings-form" onSubmit={submit}>
        {message && <div className="alert success">{message}</div>}
        {error && <div className="alert error">{error}</div>}
        <h2>Profile information</h2>
        <label>Full name<input value={fullName} onChange={(e)=>setFullName(e.target.value)} required/></label>
        <label>Email address<input value={user?.email || ""} disabled/></label>
        <button className="primary-button">Save changes</button>
      </form>
    </div>
  );
}
