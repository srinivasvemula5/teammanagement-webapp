import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/apiResponse.js";

const router = Router();
router.use(authenticate);

async function workspaceForUser(workspaceId, userId) {
  const [rows] = await pool.execute(
    `SELECT w.*, wm.role FROM workspaces w
     JOIN workspace_members wm ON wm.workspace_id=w.id
     WHERE w.id=? AND wm.user_id=?`,
    [workspaceId, userId]
  );
  return rows[0];
}

router.post("/", asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  if (!name) return res.status(400).json({ success: false, message: "Workspace name is required" });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      "INSERT INTO workspaces (name,description,owner_id) VALUES (?,?,?)",
      [name, req.body.description || null, req.user.id]
    );
    await connection.execute(
      "INSERT INTO workspace_members (workspace_id,user_id,role) VALUES (?,?,?)",
      [result.insertId, req.user.id, "Admin"]
    );
    await connection.commit();
    success(res, "Workspace created", {
      id: result.insertId,
      name,
      description: req.body.description || null,
      role: "Admin"
    }, 201);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.get("/", asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT w.*, wm.role FROM workspaces w
     JOIN workspace_members wm ON wm.workspace_id=w.id
     WHERE wm.user_id=? ORDER BY w.created_at DESC`,
    [req.user.id]
  );
  success(res, "Workspaces retrieved", rows);
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const workspace = await workspaceForUser(req.params.id, req.user.id);
  if (!workspace) return res.status(404).json({ success: false, message: "Workspace not found or inaccessible" });
  success(res, "Workspace retrieved", workspace);
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const workspace = await workspaceForUser(req.params.id, req.user.id);
  if (!workspace) return res.status(404).json({ success: false, message: "Workspace not found" });
  if (!["Admin"].includes(workspace.role) && workspace.owner_id !== req.user.id) {
    return res.status(403).json({ success: false, message: "Not authorized to update this workspace" });
  }
  await pool.execute(
    "UPDATE workspaces SET name=COALESCE(?,name),description=COALESCE(?,description) WHERE id=?",
    [req.body.name?.trim() || null, req.body.description ?? null, req.params.id]
  );
  success(res, "Workspace updated");
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  const workspace = await workspaceForUser(req.params.id, req.user.id);
  if (!workspace) return res.status(404).json({ success: false, message: "Workspace not found" });
  if (!["Admin"].includes(workspace.role) && workspace.owner_id !== req.user.id) {
    return res.status(403).json({ success: false, message: "Not authorized to delete this workspace" });
  }
  await pool.execute("DELETE FROM workspaces WHERE id=?", [req.params.id]);
  success(res, "Workspace deleted");
}));

router.get("/:id/members", asyncHandler(async (req, res) => {
  if (!await workspaceForUser(req.params.id, req.user.id)) {
    return res.status(404).json({ success: false, message: "Workspace not found" });
  }
  const [rows] = await pool.execute(
    `SELECT u.id,u.full_name,u.email,wm.role,wm.joined_at
     FROM workspace_members wm JOIN users u ON u.id=wm.user_id
     WHERE wm.workspace_id=? ORDER BY u.full_name`,
    [req.params.id]
  );
  success(res, "Workspace members retrieved", rows);
}));

router.post("/:id/members", asyncHandler(async (req, res) => {
  const workspace = await workspaceForUser(req.params.id, req.user.id);
  if (!workspace) return res.status(404).json({ success: false, message: "Workspace not found" });
  if (!["Admin"].includes(workspace.role) && workspace.owner_id !== req.user.id) {
    return res.status(403).json({ success: false, message: "Not authorized to add members" });
  }
  const role = req.body.role || "Member";
  if (!["Admin", "Project Manager", "Member"].includes(role)) {
    return res.status(400).json({ success: false, message: "Invalid workspace role" });
  }
  const [users] = await pool.execute("SELECT id FROM users WHERE email=?", [String(req.body.email || "").trim().toLowerCase()]);
  if (!users[0]) return res.status(404).json({ success: false, message: "No registered user has that email" });
  await pool.execute(
    "INSERT IGNORE INTO workspace_members (workspace_id,user_id,role) VALUES (?,?,?)",
    [req.params.id, users[0].id, role]
  );
  success(res, "Member added", { userId: users[0].id }, 201);
}));

router.delete("/:id/members/:userId", asyncHandler(async (req, res) => {
  const workspace = await workspaceForUser(req.params.id, req.user.id);
  if (!workspace || (!["Admin"].includes(workspace.role) && workspace.owner_id !== req.user.id)) {
    return res.status(403).json({ success: false, message: "Not authorized to remove members" });
  }
  await pool.execute("DELETE FROM workspace_members WHERE workspace_id=? AND user_id=?", [req.params.id, req.params.userId]);
  success(res, "Member removed");
}));

export default router;
