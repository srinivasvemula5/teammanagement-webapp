import { useEffect, useState } from "react";
import { Plus, Search, Trash2, UsersRound } from "lucide-react";
import { api } from "../services/api";
import { useOutletContext } from "react-router-dom";

export default function Projects() {
  const { refreshWorkspaces } = useOutletContext();
  const [projects,setProjects] = useState([]);
  const [workspaces,setWorkspaces] = useState([]);
  const [search,setSearch] = useState("");
  const [status,setStatus] = useState("");
  const [show,setShow] = useState(false);
  const [showWorkspace,setShowWorkspace] = useState(false);
  const [form,setForm] = useState({ workspaceId:"", name:"", description:"", status:"Planning", dueDate:"" });
  const [workspaceForm,setWorkspaceForm] = useState({ name:"", description:"" });
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const load = async () => {
    try {
      const [p,w] = await Promise.all([
        api.get(`/projects?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`),
        api.get("/workspaces")
      ]);
      setProjects(p); setWorkspaces(w);
      const firstManageable = w.find((workspace) => ["Admin","Project Manager"].includes(workspace.role));
      if ((!form.workspaceId || !w.some((workspace) => String(workspace.id) === form.workspaceId)) && firstManageable) {
        setForm((old) => ({...old,workspaceId:String(firstManageable.id)}));
      }
    } catch (err) { setError(err.message); }
  };
  useEffect(() => { load(); }, [search,status]);
  const submit = async (event) => {
    event.preventDefault();
    try { await api.post("/projects",{...form,workspaceId:Number(form.workspaceId)}); setShow(false); setForm({...form,name:"",description:"",dueDate:""}); await load(); }
    catch (err) { setError(err.message); }
  };
  const createWorkspace = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/workspaces",workspaceForm);
      setWorkspaceForm({ name:"", description:"" });
      setShowWorkspace(false);
      await load();
      await refreshWorkspaces();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const manageableWorkspaces = workspaces.filter((workspace) => ["Admin","Project Manager"].includes(workspace.role));
  const remove = async (id) => {
    if (!window.confirm("Delete this project and all its tasks?")) return;
    await api.delete(`/projects/${id}`);
    await load();
  };
  return (
    <div>
      <div className="page-heading"><div><p className="eyebrow">Workspace</p><h1>Projects</h1></div><div className="heading-actions"><button className="secondary-button" onClick={() => setShowWorkspace(true)}><UsersRound size={17}/> New workspace</button><button className="primary-button" onClick={() => setShow(true)} disabled={!manageableWorkspaces.length} title={!manageableWorkspaces.length ? "You need Admin or Project Manager role in a workspace" : ""}><Plus size={18}/> New project</button></div></div>
      {error && <div className="alert error">{error}</div>}
      {!workspaces.length && <div className="alert info">Create a workspace to start organizing projects. You’ll be its Admin and can add members.</div>}
      <div className="toolbar"><label className="inline-search"><Search size={16}/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search projects..." /></label>
        <select value={status} onChange={(e)=>setStatus(e.target.value)}><option value="">All statuses</option>{["Planning","Active","On Hold","Completed","Archived"].map((item)=><option key={item}>{item}</option>)}</select></div>
      {projects.length ? <div className="project-grid">{projects.map((project)=>(
        <article className="project-card" key={project.id}>
          <div className="project-card-top"><span className="status-pill">{project.status}</span>{["Admin","Project Manager"].includes(project.member_role) && <button className="icon-button danger" title="Delete project" onClick={()=>remove(project.id)}><Trash2 size={16}/></button>}</div>
          <h2>{project.name}</h2><p>{project.description || "No description provided."}</p>
          <div className="project-meta"><span>Owner</span><strong>{project.owner_name}</strong></div><div className="project-meta"><span>Deadline</span><strong>{project.due_date || "Not set"}</strong></div>
        </article>
      ))}</div> : <div className="empty-state"><h2>No projects found</h2><p>{workspaces.length ? "Create a project or adjust your filters." : "Create a workspace first, then add your first project."}</p>{!workspaces.length && <button className="primary-button" onClick={()=>setShowWorkspace(true)}><Plus size={18}/> Create workspace</button>}</div>}
      {show && <div className="modal-backdrop" onMouseDown={(e)=>e.target===e.currentTarget&&setShow(false)}><form className="modal" onSubmit={submit}>
        <h2>Create project</h2>
        {!manageableWorkspaces.length && <div className="alert error">You need the Admin or Project Manager role in a workspace to create projects. Create a workspace or ask a workspace Admin to update your role.</div>}
        <label>Workspace<select required value={form.workspaceId} onChange={(e)=>setForm({...form,workspaceId:e.target.value})}>{manageableWorkspaces.map((w)=><option value={w.id} key={w.id}>{w.name}</option>)}</select></label>
        <label>Project name<input required value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/></label>
        <label>Description<textarea value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})}/></label>
        <div className="form-row"><label>Status<select value={form.status} onChange={(e)=>setForm({...form,status:e.target.value})}>{["Planning","Active","On Hold","Completed","Archived"].map((item)=><option key={item}>{item}</option>)}</select></label><label>Due date<input type="date" value={form.dueDate} onChange={(e)=>setForm({...form,dueDate:e.target.value})}/></label></div>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setShow(false)}>Cancel</button>{!workspaces.length && <button type="button" className="secondary-button" onClick={()=>{setShow(false);setShowWorkspace(true);}}>Create workspace</button>}<button className="primary-button" disabled={!manageableWorkspaces.length}>Create project</button></div>
      </form></div>}
      {showWorkspace && <div className="modal-backdrop" onMouseDown={(e)=>e.target===e.currentTarget&&setShowWorkspace(false)}><form className="modal" onSubmit={createWorkspace}>
        <h2>Create workspace</h2>
        <p className="muted">A workspace holds your projects and team. You’ll be added as its Admin.</p>
        <label>Workspace name<input autoFocus required maxLength={150} value={workspaceForm.name} onChange={(e)=>setWorkspaceForm({...workspaceForm,name:e.target.value})} placeholder="e.g. Product team"/></label>
        <label>Description<textarea maxLength={2000} value={workspaceForm.description} onChange={(e)=>setWorkspaceForm({...workspaceForm,description:e.target.value})} placeholder="What is this workspace for?"/></label>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setShowWorkspace(false)}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? "Creating..." : "Create workspace"}</button></div>
      </form></div>}
    </div>
  );
}
