import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/apiResponse.js";

const router = Router();
router.use(authenticate);

router.get("/", asyncHandler(async (req, res) => {
  const [users] = await pool.execute("SELECT id,full_name,email,created_at FROM users ORDER BY full_name");
  success(res, "Users retrieved", users);
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    "SELECT id,full_name,email,created_at FROM users WHERE id=?",
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ success: false, message: "User not found" });
  success(res, "User retrieved", rows[0]);
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  if (Number(req.params.id) !== req.user.id) {
    return res.status(403).json({ success: false, message: "You can only update your own profile" });
  }
  const fullName = String(req.body.fullName || "").trim();
  if (!fullName) return res.status(400).json({ success: false, message: "Full name is required" });
  await pool.execute("UPDATE users SET full_name=? WHERE id=?", [fullName, req.user.id]);
  success(res, "Profile updated", { id: req.user.id, full_name: fullName, email: req.user.email });
}));

export default router;
