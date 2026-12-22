import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api } from "../services/api";

const columns = ["To Do","In Progress","In Review","Completed","Blocked"];

export default function Tasks() {
  const [tasks,setTasks] = useState([]);
  const [projects,setProjects] = useState([]);
  const [members,setMembers] = useState([]);
  const [filters,setFilters] = useState({ search:"", status:"", priority:"", projectId:"" });
  const [show,setShow] = useState(false);
  const [form,setForm] = useState({ projectId:"",title:"",description:"",assignedTo:"",priority:"Medium",status:"To Do",dueDate:"" });
  const [error,setError] = useState("");
  const load = async () => {
    try {
      const query = new URLSearchParams();
      if (filters.search) query.set("search",filters.search);
      if (filters.status) query.set("status",filters.status);
      if (filters.priority) query.set("priority",filters.priority);
      if (filters.projectId) query.set("projectId",filters.projectId);
      const [taskData,projectData] = await Promise.all([api.get(`/tasks?${query}`),api.get("/projects")]);
      setTasks(taskData); setProjects(projectData);
      if (!form.projectId && projectData[0]) setForm((old)=>({...old,projectId:String(projectData[0].id)}));
    } catch (err) { setError(err.message); }
  };
  useEffect(()=>{ load(); },[filters]);
  useEffect(()=>{
    if (form.projectId) api.get(`/projects/${form.projectId}/members`).then(setMembers).catch(()=>setMembers([]));
  },[form.projectId]);
  const submit = async (event) => {
    event.preventDefault();
    try {
      await api.post("/tasks",{...form,projectId:Number(form.projectId),assignedTo:form.assignedTo?Number(form.assignedTo):null});
      setShow(false); setForm({...form,title:"",description:"",assignedTo:"",dueDate:""});
      await load();
    } catch (err) { setError(err.message); }
  };
  const changeStatus = async (taskId,status) => {
    try { await api.patch(`/tasks/${taskId}`,{status}); await load(); } catch (err) { setError(err.message); }
  };
  return (
    <div>
      <div className="page-heading"><div><p className="eyebrow">Work</p><h1>Task Board</h1></div><button className="primary-button" onClick={()=>setShow(true)}><Plus size={18}/> New task</button></div>
      {error && <div className="alert error">{error}</div>}
      <div className="toolbar">
        <label className="inline-search"><Search size={16}/><input value={filters.search} onChange={(e)=>setFilters({...filters,search:e.target.value})} placeholder="Search tasks..."/></label>
        <select value={filters.status} onChange={(e)=>setFilters({...filters,status:e.target.value})}><option value="">All statuses</option>{columns.map((item)=><option key={item}>{item}</option>)}</select>
        <select value={filters.priority} onChange={(e)=>setFilters({...filters,priority:e.target.value})}><option value="">All priorities</option>{["Low","Medium","High","Critical"].map((item)=><option key={item}>{item}</option>)}</select>
        <select value={filters.projectId} onChange={(e)=>setFilters({...filters,projectId:e.target.value})}><option value="">All projects</option>{projects.map((p)=><option value={p.id} key={p.id}>{p.name}</option>)}</select>
      </div>
      <div className="kanban">
        {columns.map((column)=>{
          const columnTasks=tasks.filter((task)=>task.status===column);
          return <section className="kanban-column" key={column}><div className="kanban-heading"><h2>{column}</h2><span>{columnTasks.length}</span></div>
            <div className="kanban-list">{columnTasks.map((task)=><article className="task-card" key={task.id}>
              <div className="task-card-top"><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span><span className="task-project">{task.project_name}</span></div>
              <h3>{task.title}</h3><p>{task.description || "No description"}</p>
              <div className="task-card-footer"><span>{task.assignee_name || "Unassigned"}</span><span>{task.due_date || "No date"}</span></div>
              <select className="status-select" value={task.status} onChange={(e)=>changeStatus(task.id,e.target.value)} aria-label={`Status for ${task.title}`}>{columns.map((item)=><option key={item}>{item}</option>)}</select>
            </article>)}
            {!columnTasks.length && <div className="column-empty">No tasks</div>}
          </div></section>;
        })}
      </div>
      {show && <div className="modal-backdrop" onMouseDown={(e)=>e.target===e.currentTarget&&setShow(false)}><form className="modal" onSubmit={submit}>
        <h2>Create task</h2>
        <label>Project<select required value={form.projectId} onChange={(e)=>setForm({...form,projectId:e.target.value})}>{projects.map((p)=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
        <label>Task title<input required value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})}/></label>
        <label>Description<textarea value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})}/></label>
        <div className="form-row"><label>Assignee<select value={form.assignedTo} onChange={(e)=>setForm({...form,assignedTo:e.target.value})}><option value="">Unassigned</option>{members.map((m)=><option value={m.id} key={m.id}>{m.full_name}</option>)}</select></label><label>Priority<select value={form.priority} onChange={(e)=>setForm({...form,priority:e.target.value})}>{["Low","Medium","High","Critical"].map((item)=><option key={item}>{item}</option>)}</select></label></div>
        <div className="form-row"><label>Status<select value={form.status} onChange={(e)=>setForm({...form,status:e.target.value})}>{columns.map((item)=><option key={item}>{item}</option>)}</select></label><label>Due date<input type="date" value={form.dueDate} onChange={(e)=>setForm({...form,dueDate:e.target.value})}/></label></div>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setShow(false)}>Cancel</button><button className="primary-button" disabled={!projects.length}>Create task</button></div>
      </form></div>}
    </div>
  );
}
