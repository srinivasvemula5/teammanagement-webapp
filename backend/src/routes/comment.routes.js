import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/apiResponse.js";

const router = Router();

router.get("/tasks/:id/comments", authenticate, asyncHandler(async (req, res) => {
  const [access] = await pool.execute(
    `SELECT pm.id FROM project_members pm
     JOIN tasks t ON t.project_id=pm.project_id
     WHERE t.id=? AND pm.user_id=?`,
    [req.params.id,req.user.id]
  );
  if (!access.length) return res.status(404).json({ success: false, message: "Task not found or inaccessible" });
  const [rows] = await pool.execute(
    `SELECT c.*,u.full_name AS author_name FROM comments c
     JOIN users u ON u.id=c.user_id WHERE c.task_id=? ORDER BY c.created_at ASC`,
    [req.params.id]
  );
  success(res, "Comments retrieved", rows);
}));

router.post("/tasks/:id/comments", authenticate, asyncHandler(async (req, res) => {
  const content = String(req.body.content || "").trim();
  if (!content) return res.status(400).json({ success: false, message: "Comment content is required" });
  const [access] = await pool.execute(
    `SELECT pm.id FROM project_members pm JOIN tasks t ON t.project_id=pm.project_id
     WHERE t.id=? AND pm.user_id=?`,
    [req.params.id,req.user.id]
  );
  if (!access.length) return res.status(404).json({ success: false, message: "Task not found or inaccessible" });
  const [result] = await pool.execute(
    "INSERT INTO comments (task_id,user_id,content) VALUES (?,?,?)",
    [req.params.id,req.user.id,content]
  );
  success(res, "Comment created", { id: result.insertId, content }, 201);
}));

router.patch("/comments/:id", authenticate, asyncHandler(async (req, res) => {
  const [rows] = await pool.execute("SELECT * FROM comments WHERE id=?", [req.params.id]);
  if (!rows[0]) return res.status(404).json({ success: false, message: "Comment not found" });
  if (rows[0].user_id !== req.user.id) return res.status(403).json({ success: false, message: "You can only edit your own comments" });
  const content = String(req.body.content || "").trim();
  if (!content) return res.status(400).json({ success: false, message: "Comment content is required" });
  await pool.execute("UPDATE comments SET content=? WHERE id=?", [content,req.params.id]);
  success(res, "Comment updated");
}));

router.delete("/comments/:id", authenticate, asyncHandler(async (req, res) => {
  const [rows] = await pool.execute("SELECT * FROM comments WHERE id=?", [req.params.id]);
  if (!rows[0]) return res.status(404).json({ success: false, message: "Comment not found" });
  if (rows[0].user_id !== req.user.id) return res.status(403).json({ success: false, message: "You can only delete your own comments" });
  await pool.execute("DELETE FROM comments WHERE id=?", [req.params.id]);
  success(res, "Comment deleted");
}));

export default router;
