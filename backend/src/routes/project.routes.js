import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/apiResponse.js";

const router = Router();
router.use(authenticate);

async function projectForUser(projectId, userId) {
  const [rows] = await pool.execute(
    `SELECT p.*,pm.role AS member_role, w.owner_id AS workspace_owner_id
     FROM projects p
     JOIN project_members pm ON pm.project_id=p.id
     JOIN workspaces w ON w.id=p.workspace_id
     WHERE p.id=? AND pm.user_id=?`,
    [projectId, userId]
  );
  return rows[0];
}

function canManage(project, userId) {
  return project && (project.owner_id === userId || ["Admin","Project Manager"].includes(project.member_role));
}

router.get("/", asyncHandler(async (req, res) => {
  let sql = `SELECT p.*,u.full_name AS owner_name,pm.role AS member_role
    FROM projects p
    JOIN project_members pm ON pm.project_id=p.id
    JOIN users u ON u.id=p.owner_id
    WHERE pm.user_id=?`;
  const params = [req.user.id];
  if (req.query.search) { sql += " AND p.name LIKE ?"; params.push(`%${req.query.search}%`); }
  if (req.query.status) { sql += " AND p.status=?"; params.push(req.query.status); }
  sql += req.query.sort === "due_date" ? " ORDER BY p.due_date ASC" : " ORDER BY p.created_at DESC";
  const [rows] = await pool.execute(sql, params);
  success(res, "Projects retrieved", rows);
}));

router.post("/", asyncHandler(async (req, res) => {
  const { workspaceId, name, description, status, startDate, dueDate } = req.body;
  if (!workspaceId || !name) return res.status(400).json({ success: false, message: "Workspace and project name are required" });
  const [membership] = await pool.execute(
    "SELECT role FROM workspace_members WHERE workspace_id=? AND user_id=?",
    [workspaceId, req.user.id]
  );
  if (!membership.length || membership[0].role === "Member") {
    return res.status(403).json({ success: false, message: "Only admins or project managers can create projects" });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO projects (workspace_id,name,description,status,start_date,due_date,owner_id)
       VALUES (?,?,?,?,?,?,?)`,
      [workspaceId,name.trim(),description || null,status || "Planning",startDate || null,dueDate || null,req.user.id]
    );
    await connection.execute(
      "INSERT INTO project_members (project_id,user_id,role) VALUES (?,?,?)",
      [result.insertId,req.user.id,"Admin"]
    );
    await connection.commit();
    success(res, "Project created", { id: result.insertId, name, description, status: status || "Planning" }, 201);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const project = await projectForUser(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found or inaccessible" });
  success(res, "Project retrieved", project);
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const project = await projectForUser(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found" });
  if (!canManage(project, req.user.id)) return res.status(403).json({ success: false, message: "Not authorized to update this project" });
  await pool.execute(
    `UPDATE projects SET name=COALESCE(?,name),description=COALESCE(?,description),
     status=COALESCE(?,status),start_date=COALESCE(?,start_date),due_date=COALESCE(?,due_date) WHERE id=?`,
    [req.body.name?.trim() || null, req.body.description ?? null, req.body.status || null,
     req.body.startDate || null, req.body.dueDate || null, req.params.id]
  );
  success(res, "Project updated");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  const project = await projectForUser(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found" });
  if (!canManage(project, req.user.id)) return res.status(403).json({ success: false, message: "Not authorized to delete this project" });
  await pool.execute("DELETE FROM projects WHERE id=?", [req.params.id]);
  success(res, "Project deleted");
}));

router.get("/:id/members", asyncHandler(async (req, res) => {
  if (!await projectForUser(req.params.id, req.user.id)) {
    return res.status(404).json({ success: false, message: "Project not found" });
  }
  const [rows] = await pool.execute(
    `SELECT u.id,u.full_name,u.email,pm.role,pm.joined_at
     FROM project_members pm JOIN users u ON u.id=pm.user_id
     WHERE pm.project_id=? ORDER BY u.full_name`,
    [req.params.id]
  );
  success(res, "Project members retrieved", rows);
}));

router.post("/:id/members", asyncHandler(async (req, res) => {
  const project = await projectForUser(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found" });
  if (!canManage(project, req.user.id)) return res.status(403).json({ success: false, message: "Not authorized to add members" });
  const role = req.body.role || "Member";
  if (!["Admin", "Project Manager", "Member"].includes(role)) {
    return res.status(400).json({ success: false, message: "Invalid project role" });
  }
  if (role === "Admin") {
    const [workspaceAdmins] = await pool.execute(
      "SELECT id FROM workspace_members WHERE workspace_id=? AND user_id=? AND role='Admin'",
      [project.workspace_id, req.user.id]
    );
    if (!workspaceAdmins.length) {
      return res.status(403).json({ success: false, message: "Only a workspace Admin can assign the project Admin role" });
    }
  }
  const [users] = await pool.execute("SELECT id FROM users WHERE email=?", [String(req.body.email || "").trim().toLowerCase()]);
  if (!users[0]) return res.status(404).json({ success: false, message: "No registered user has that email" });
  const [workspaceMember] = await pool.execute(
    "SELECT id FROM workspace_members WHERE workspace_id=? AND user_id=?",
    [project.workspace_id, users[0].id]
  );
  if (!workspaceMember.length) return res.status(400).json({ success: false, message: "User must belong to the workspace" });
  await pool.execute(
    "INSERT IGNORE INTO project_members (project_id,user_id,role) VALUES (?,?,?)",
    [req.params.id,users[0].id,role]
  );
  success(res, "Project member added", { userId: users[0].id }, 201);
}));

router.delete("/:id/members/:userId", asyncHandler(async (req, res) => {
  const project = await projectForUser(req.params.id, req.user.id);
  if (!project || !canManage(project, req.user.id)) {
    return res.status(403).json({ success: false, message: "Not authorized to remove members" });
  }
  await pool.execute("DELETE FROM project_members WHERE project_id=? AND user_id=?", [req.params.id,req.params.userId]);
  success(res, "Project member removed");
}));

export default router;
