import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../services/api";
import { Link, useOutletContext } from "react-router-dom";

export default function Team() {
  const { workspaces, selectedWorkspace } = useOutletContext();
  const [members,setMembers] = useState([]);
  const [email,setEmail] = useState("");
  const [role,setRole] = useState("Member");
  const [error,setError] = useState("");
  const loadMembers = async () => {
    try {
      if (selectedWorkspace) {
        setMembers(await api.get(`/workspaces/${selectedWorkspace.id}/members`));
      } else {
        setMembers([]);
      }
    } catch (err) { setError(err.message); }
  };
  useEffect(()=>{ loadMembers(); },[selectedWorkspace?.id]);
  const addMember = async (event) => {
    event.preventDefault();
    if (!selectedWorkspace) return;
    try { await api.post(`/workspaces/${selectedWorkspace.id}/members`,{email,role}); setEmail(""); await loadMembers(); }
    catch (err) { setError(err.message); }
  };
  return (
    <div>
      <div className="page-heading"><div><p className="eyebrow">{selectedWorkspace?.name || "Workspace"}</p><h1>Team</h1></div></div>
      {error && <div className="alert error">{error}</div>}
      {!workspaces.length ? <div className="empty-state"><h2>No workspace yet</h2><p>Create a workspace before adding or viewing its team.</p><Link className="primary-button" to="/projects">Go to workspaces</Link></div> : <div className="team-layout">
        <section className="panel"><div className="panel-heading"><h2>Workspace members</h2><span>{members.length} people</span></div>
          <div className="member-list">{members.map((member)=><div className="member-row" key={member.id}><div className="avatar">{member.full_name.slice(0,1)}</div><div className="member-copy"><strong>{member.full_name}</strong><span>{member.email}</span></div><span className="status-pill">{member.role}</span></div>)}</div>
        </section>
        {selectedWorkspace?.role === "Admin" ? <form className="panel team-form" onSubmit={addMember}><h2>Add member</h2><p className="muted">Add an existing TeamFlow account to this workspace.</p><label>Email address<input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="name@company.com"/></label><label>Role<select value={role} onChange={(e)=>setRole(e.target.value)}><option>Member</option><option>Project Manager</option><option>Admin</option></select></label><button className="primary-button"><Plus size={18}/> Add member</button></form> : <div className="panel"><h2>Role permissions</h2><p className="muted">Your role is <strong>{selectedWorkspace?.role}</strong>. Workspace Admins can add members and assign roles. Project Managers can create and manage projects. Members can work on tasks and comment.</p></div>}
      </div>}
    </div>
  );
}
