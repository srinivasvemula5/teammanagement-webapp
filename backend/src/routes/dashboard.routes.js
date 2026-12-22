import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/apiResponse.js";

const router = Router();
router.use(authenticate);

router.get("/summary", asyncHandler(async (req, res) => {
  const [[projects]] = await pool.execute(
    "SELECT COUNT(*) AS count FROM projects p JOIN project_members pm ON pm.project_id=p.id WHERE pm.user_id=?",
    [req.user.id]
  );
  const [[tasks]] = await pool.execute(
    `SELECT COUNT(*) AS count FROM tasks t JOIN project_members pm ON pm.project_id=t.project_id
     WHERE pm.user_id=?`,
    [req.user.id]
  );
  const [statusRows] = await pool.execute(
    `SELECT t.status,COUNT(*) AS count FROM tasks t
     JOIN project_members pm ON pm.project_id=t.project_id
     WHERE pm.user_id=? GROUP BY t.status`,
    [req.user.id]
  );
  const [[overdue]] = await pool.execute(
    `SELECT COUNT(*) AS count FROM tasks t JOIN project_members pm ON pm.project_id=t.project_id
     WHERE pm.user_id=? AND t.due_date < CURDATE() AND t.status <> 'Completed'`,
    [req.user.id]
  );
  const [[assigned]] = await pool.execute(
    `SELECT COUNT(*) AS count FROM tasks t JOIN project_members pm ON pm.project_id=t.project_id
     WHERE pm.user_id=? AND t.assigned_to=?`,
    [req.user.id,req.user.id]
  );
  const status = Object.fromEntries(statusRows.map((row) => [row.status,row.count]));
  success(res, "Dashboard summary", {
    totalProjects: projects.count,
    totalTasks: tasks.count,
    completedTasks: status.Completed || 0,
    pendingTasks: status["To Do"] || 0,
    inProgressTasks: status["In Progress"] || 0,
    overdueTasks: overdue.count,
    assignedTasks: assigned.count
  });
}));

router.get("/recent-activity", asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT a.*,u.full_name AS user_name FROM activity_logs a
     JOIN workspace_members wm ON wm.workspace_id=a.workspace_id
     JOIN users u ON u.id=a.user_id
     WHERE wm.user_id=? ORDER BY a.created_at DESC LIMIT 10`,
    [req.user.id]
  );
  success(res, "Recent activity", rows);
}));

router.get("/upcoming-tasks", asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT t.*,p.name AS project_name,u.full_name AS assignee_name
     FROM tasks t
     JOIN projects p ON p.id=t.project_id
     JOIN project_members pm ON pm.project_id=p.id
     LEFT JOIN users u ON u.id=t.assigned_to
     WHERE pm.user_id=? AND t.status <> 'Completed' AND t.due_date IS NOT NULL
     ORDER BY t.due_date ASC LIMIT 10`,
    [req.user.id]
  );
  success(res, "Upcoming tasks", rows);
}));

export default router;
