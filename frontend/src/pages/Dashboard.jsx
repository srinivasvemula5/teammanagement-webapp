import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FolderKanban, CheckCircle2, CircleDashed, Clock3, TriangleAlert, UserRound } from "lucide-react";
import { api } from "../services/api";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      api.get("/dashboard/summary"),
      api.get("/dashboard/upcoming-tasks"),
      api.get("/projects")
    ]).then(([summaryData, taskData, projectData]) => {
      setSummary(summaryData); setTasks(taskData); setProjects(projectData);
    }).catch((err) => setError(err.message));
  }, []);
  const cards = summary ? [
    ["Total projects", summary.totalProjects, FolderKanban],
    ["Total tasks", summary.totalTasks, CheckCircle2],
    ["Completed", summary.completedTasks, CircleDashed],
    ["Overdue", summary.overdueTasks, TriangleAlert],
    ["In progress", summary.inProgressTasks, Clock3],
    ["Assigned to me", summary.assignedTasks, UserRound]
  ] : [];
  return (
    <div>
      <div className="page-heading"><div><p className="eyebrow">Overview</p><h1>Dashboard</h1></div>
        <div className="heading-actions"><Link className="secondary-button" to="/projects">Create Project</Link><Link className="primary-button" to="/tasks">Create Task</Link></div>
      </div>
      {error && <div className="alert error">{error}</div>}
      {!summary ? <div className="loading-state">Loading dashboard...</div> : <>
        <section className="stat-grid">{cards.map(([label,value,Icon]) => (
          <article className="stat-card" key={label}><div className="stat-icon"><Icon size={20} /></div><div><span>{label}</span><strong>{value}</strong></div></article>
        ))}</section>
        <section className="dashboard-grid">
          <article className="panel"><div className="panel-heading"><h2>Upcoming deadlines</h2><Link to="/tasks">View all</Link></div>
            {tasks.length ? <div className="list">{tasks.map((task) => (
              <div className="list-row" key={task.id}><div><strong>{task.title}</strong><span>{task.project_name}</span></div><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span><span>{task.due_date || "No date"}</span></div>
            ))}</div> : <div className="empty-state">No upcoming tasks</div>}
          </article>
          <article className="panel"><div className="panel-heading"><h2>Recent projects</h2><Link to="/projects">View all</Link></div>
            {projects.length ? <div className="list">{projects.slice(0,5).map((project) => (
              <div className="list-row" key={project.id}><div><strong>{project.name}</strong><span>{project.description || "No description"}</span></div><span className="status-pill">{project.status}</span></div>
            ))}</div> : <div className="empty-state">No projects yet</div>}
          </article>
        </section>
      </>}
    </div>
  );
}
