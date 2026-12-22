import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/apiResponse.js";

const router = Router();
router.use(authenticate);

async function accessibleProject(projectId, userId) {
  const [rows] = await pool.execute(
    `SELECT p.*,pm.role AS member_role FROM projects p
     JOIN project_members pm ON pm.project_id=p.id
     WHERE p.id=? AND pm.user_id=?`,
    [projectId,userId]
  );
  return rows[0];
}

async function taskForUser(taskId, userId) {
  const [rows] = await pool.execute(
    `SELECT t.*,pm.role AS member_role
     FROM tasks t
     JOIN project_members pm ON pm.project_id=t.project_id
     WHERE t.id=? AND pm.user_id=?`,
    [taskId,userId]
  );
  return rows[0];
}

function canManage(task, userId) {
  return task.created_by === userId || ["Admin","Project Manager"].includes(task.member_role);
}

router.post("/", asyncHandler(async (req, res) => {
  const { projectId,title,description,assignedTo,priority,status,startDate,dueDate } = req.body;
  if (!projectId || !title?.trim()) return res.status(400).json({ success: false, message: "Project and task title are required" });
  const project = await accessibleProject(projectId, req.user.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found or inaccessible" });
  if (project.member_role === "Member" && project.owner_id !== req.user.id) {
    return res.status(403).json({ success: false, message: "Not authorized to create tasks" });
  }
  if (assignedTo) {
    const [assignees] = await pool.execute(
      "SELECT id FROM project_members WHERE project_id=? AND user_id=?",
      [projectId,assignedTo]
    );
    if (!assignees.length) return res.status(400).json({ success: false, message: "Assignee must be a member of the project" });
  }
  const [result] = await pool.execute(
    `INSERT INTO tasks (project_id,title,description,assigned_to,created_by,priority,status,start_date,due_date)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [projectId,title.trim(),description || null,assignedTo || null,req.user.id,priority || "Medium",status || "To Do",startDate || null,dueDate || null]
  );
  await pool.execute(
    "INSERT INTO activity_logs (workspace_id,user_id,entity_type,entity_id,action,description) VALUES (?,?,?,?,?,?)",
    [project.workspace_id,req.user.id,"task",result.insertId,"created",`Created task ${title.trim()}`]
  );
  success(res, "Task created", { id: result.insertId, title: title.trim() }, 201);
}));

router.get("/", asyncHandler(async (req, res) => {
  let sql = `SELECT t.*,p.name AS project_name,u.full_name AS assignee_name
    FROM tasks t
    JOIN projects p ON p.id=t.project_id
    JOIN project_members pm ON pm.project_id=p.id
    LEFT JOIN users u ON u.id=t.assigned_to
    WHERE pm.user_id=?`;
  const params = [req.user.id];
  if (req.query.projectId) { sql += " AND t.project_id=?"; params.push(req.query.projectId); }
  if (req.query.status) { sql += " AND t.status=?"; params.push(req.query.status); }
  if (req.query.priority) { sql += " AND t.priority=?"; params.push(req.query.priority); }
  if (req.query.assigneeId) { sql += " AND t.assigned_to=?"; params.push(req.query.assigneeId); }
  if (req.query.search) { sql += " AND t.title LIKE ?"; params.push(`%${req.query.search}%`); }
  if (req.query.mine === "true") { sql += " AND t.assigned_to=?"; params.push(req.user.id); }
  sql += req.query.sort === "due_date" ? " ORDER BY t.due_date ASC" : " ORDER BY t.updated_at DESC";
  const [rows] = await pool.execute(sql, params);
  success(res, "Tasks retrieved", rows);
}));

router.get("/projects/:projectId", asyncHandler(async (req, res) => {
  const project = await accessibleProject(req.params.projectId, req.user.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found or inaccessible" });
  const [rows] = await pool.execute(
    `SELECT t.*,p.name AS project_name,u.full_name AS assignee_name
     FROM tasks t JOIN projects p ON p.id=t.project_id
     LEFT JOIN users u ON u.id=t.assigned_to
     WHERE t.project_id=? ORDER BY t.due_date ASC`,
    [req.params.projectId]
  );
  success(res, "Project tasks retrieved", rows);
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const task = await taskForUser(req.params.id, req.user.id);
  if (!task) return res.status(404).json({ success: false, message: "Task not found or inaccessible" });
  const [comments] = await pool.execute(
    `SELECT c.*,u.full_name AS author_name FROM comments c
     JOIN users u ON u.id=c.user_id WHERE c.task_id=? ORDER BY c.created_at ASC`,
    [req.params.id]
  );
  success(res, "Task retrieved", { ...task, comments });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const task = await taskForUser(req.params.id, req.user.id);
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });
  const changingStatusOnly = ["status"].every((key) => Object.prototype.hasOwnProperty.call(req.body, key));
  if (!canManage(task, req.user.id) && !(changingStatusOnly && task.assigned_to === req.user.id)) {
    return res.status(403).json({ success: false, message: "Not authorized to update this task" });
  }
  if (req.body.assignedTo) {
    const [assignees] = await pool.execute(
      "SELECT id FROM project_members WHERE project_id=? AND user_id=?",
      [task.project_id,req.body.assignedTo]
    );
    if (!assignees.length) return res.status(400).json({ success: false, message: "Assignee must be a project member" });
  }
  await pool.execute(
    `UPDATE tasks SET title=COALESCE(?,title),description=COALESCE(?,description),
     assigned_to=COALESCE(?,assigned_to),priority=COALESCE(?,priority),status=COALESCE(?,status),
     start_date=COALESCE(?,start_date),due_date=COALESCE(?,due_date) WHERE id=?`,
    [req.body.title?.trim() || null,req.body.description ?? null,req.body.assignedTo || null,
     req.body.priority || null,req.body.status || null,req.body.startDate || null,req.body.dueDate || null,req.params.id]
  );
  success(res, "Task updated");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  const task = await taskForUser(req.params.id, req.user.id);
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });
  if (!canManage(task, req.user.id)) return res.status(403).json({ success: false, message: "Not authorized to delete this task" });
  await pool.execute("DELETE FROM tasks WHERE id=?", [req.params.id]);
  success(res, "Task deleted");
}));

export default router;
