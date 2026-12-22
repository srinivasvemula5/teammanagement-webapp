import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { LayoutDashboard, CheckSquare, FolderKanban, Users, Settings, LogOut, Bell, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(localStorage.getItem("teamflow-workspace") || "");
  const [workspaceError, setWorkspaceError] = useState("");
  const refreshWorkspaces = useCallback(async () => {
    try {
      const items = await api.get("/workspaces");
      setWorkspaces(items);
      setSelectedWorkspaceId((current) => {
        const selected = items.find((workspace) => String(workspace.id) === String(current));
        const nextId = String((selected || items[0] || {}).id || "");
        if (nextId) localStorage.setItem("teamflow-workspace", nextId);
        else localStorage.removeItem("teamflow-workspace");
        return nextId;
      });
      setWorkspaceError("");
    } catch (error) {
      setWorkspaceError(error.message);
    }
  }, []);
  useEffect(() => { refreshWorkspaces(); }, [refreshWorkspaces]);
  const selectedWorkspace = workspaces.find((workspace) => String(workspace.id) === String(selectedWorkspaceId));
  const changeWorkspace = (event) => {
    setSelectedWorkspaceId(event.target.value);
    localStorage.setItem("teamflow-workspace", event.target.value);
  };
  const links = [
    ["/", LayoutDashboard, "Dashboard"],
    ["/tasks", CheckSquare, "My Tasks"],
    ["/projects", FolderKanban, "Projects"],
    ["/team", Users, "Team"],
    ["/settings", Settings, "Settings"]
  ];
  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">T</span><span>TeamFlow</span></div>
        <nav>
          {links.map(([to, Icon, label]) => (
            <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="nav-link logout" onClick={handleLogout}><LogOut size={18} /><span>Logout</span></button>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <label className="global-search"><Search size={17} /><input aria-label="Search" placeholder="Search anything..." /></label>
          <div className="topbar-actions">
            {workspaces.length > 0 && <label className="workspace-switcher"><span>Workspace</span><select aria-label="Current workspace" value={selectedWorkspaceId} onChange={changeWorkspace}>{workspaces.map((workspace)=><option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}</select></label>}
            <button className="icon-button" title="Notifications"><Bell size={18} /></button>
            <div className="avatar">{user?.full_name?.slice(0, 1) || "U"}</div>
            <div className="profile-copy"><strong>{user?.full_name}</strong><span>{selectedWorkspace ? selectedWorkspace.role : "No workspace"}</span></div>
          </div>
        </header>
        <main className="content">{workspaceError && <div className="alert error">{workspaceError}</div>}<Outlet context={{ workspaces, selectedWorkspace, refreshWorkspaces }} /></main>
      </div>
    </div>
  );
}
