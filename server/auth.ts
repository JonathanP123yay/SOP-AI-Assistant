import { Request, Response, RequestHandler } from "express";
import { storage } from "./storage";
import crypto from "crypto";

function hashPassword(password: string): string {
  return crypto.pbkdf2Sync(password, "express-ai-salt", 100000, 64, "sha512").toString("hex");
}

function generateCode(): string {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

function safeUserResponse(user: { id: number; name: string; email: string; code: string; isManager: boolean | null }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    code: user.code,
    isManager: user.isManager ?? false,
  };
}

export async function signup(req: Request, res: Response) {
  try {
    const { name, email, password, isManager } = req.body;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({ message: "Name must be at least 2 characters" });
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }
    if (!password || typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existing = await storage.getUserByEmail(email.toLowerCase().trim());
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists. Try signing in." });
    }

    const passwordHash = hashPassword(password);
    const code = generateCode();

    const user = await storage.createUser({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      code,
      isManager: !!isManager,
    });

    (req.session as any).userId = user.id;
    res.status(201).json(safeUserResponse(user));
  } catch (err: any) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Failed to create account. Please try again." });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await storage.getUserByEmail(email.toLowerCase().trim());
    if (!user) {
      return res.status(401).json({ message: "No account found with that email address" });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ message: "Incorrect password. Please try again." });
    }

    (req.session as any).userId = user.id;
    res.json(safeUserResponse(user));
  } catch (err: any) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Failed to sign in. Please try again." });
  }
}

export async function logout(req: Request, res: Response) {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
      return res.status(500).json({ message: "Failed to sign out" });
    }
    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
}

export async function me(req: Request, res: Response) {
  try {
    const userId = (req.session as any)?.userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });

    const user = await storage.getUser(userId);
    if (!user) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: "Not authenticated" });
    }

    res.json(safeUserResponse(user));
  } catch (err: any) {
    console.error("Me error:", err);
    res.status(500).json({ message: "Failed to fetch user" });
  }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const userId = (req.session as any)?.userId;
  if (!userId) return res.status(401).json({ message: "Not authenticated" });
  (req as any).userId = userId;
  next();
};
