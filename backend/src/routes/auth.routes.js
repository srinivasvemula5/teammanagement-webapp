import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/database.js";
import { config } from "../config/environment.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/apiResponse.js";

const router = Router();

function setTokenCookie(res, user) {
  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.nodeEnv === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
  return token;
}

router.post("/register", asyncHandler(async (req, res) => {
  const { fullName, email, password, confirmPassword } = req.body;
  if (!fullName || !email || !password || password !== confirmPassword) {
    return res.status(400).json({ success: false, message: "Name, email, and matching passwords are required" });
  }
  if (password.length < 8) return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
  const normalizedEmail = email.trim().toLowerCase();
  const [existing] = await pool.execute("SELECT id FROM users WHERE email = ?", [normalizedEmail]);
  if (existing.length) return res.status(409).json({ success: false, message: "An account with this email already exists" });
  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.execute(
    "INSERT INTO users (full_name,email,password_hash) VALUES (?,?,?)",
    [fullName.trim(), normalizedEmail, passwordHash]
  );
  const user = { id: result.insertId, full_name: fullName.trim(), email: normalizedEmail };
  const token = setTokenCookie(res, user);
  success(res, "Registration successful", { user, token }, 201);
}));

router.post("/login", asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required" });
  const [rows] = await pool.execute(
    "SELECT id,full_name,email,password_hash FROM users WHERE email = ?",
    [email.trim().toLowerCase()]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }
  const safeUser = { id: user.id, full_name: user.full_name, email: user.email };
  const token = setTokenCookie(res, safeUser);
  success(res, "Login successful", { user: safeUser, token });
}));

router.post("/logout", (req, res) => {
  res.clearCookie("token");
  success(res, "Logout successful");
});

router.get("/me", authenticate, (req, res) => {
  success(res, "Current user", { user: req.user });
});

export default router;
