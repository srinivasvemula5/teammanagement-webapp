import jwt from "jsonwebtoken";
import { config } from "../config/environment.js";
import { pool } from "../config/database.js";

export async function authenticate(req, res, next) {
  const token = req.cookies?.token || req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ success: false, message: "Authentication required" });
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const [rows] = await pool.execute(
      "SELECT id, full_name, email FROM users WHERE id = ?",
      [payload.sub]
    );
    if (!rows[0]) return res.status(401).json({ success: false, message: "Invalid session" });
    req.user = rows[0];
    next();
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired session" });
  }
}
