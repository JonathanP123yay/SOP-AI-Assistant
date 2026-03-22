import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { llamaChatCompletion } from "./llama";
import crypto from "crypto";
import { signup, login, logout, me, requireAuth } from "./auth";

function generateCode(): string {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

// For demonstration: In a real app, this would be a secure Replit Secret
const SERVER_SECRET_KEY = process.env.SESSION_SECRET || "default-secret-key-change-me";

function encrypt(text: string) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", crypto.scryptSync(SERVER_SECRET_KEY, "salt", 32), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString("hex") + ":" + encrypted.toString("hex");
}

function decrypt(text: string) {
  const textParts = text.split(":");
  const iv = Buffer.from(textParts.shift()!, "hex");
  const encryptedText = Buffer.from(textParts.join(":"), "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", crypto.scryptSync(SERVER_SECRET_KEY, "salt", 32), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}

function sign(text: string) {
  // Simple HMAC signature. To use your own custom logic, replace this function.
  return crypto.createHmac("sha256", SERVER_SECRET_KEY).update(text).digest("hex");
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // -- Auth --
  app.post("/api/auth/signup", signup);
  app.post("/api/auth/login", login);
  app.post("/api/auth/logout", logout);
  app.get("/api/auth/me", me);
  app.delete("/api/users/:id", requireAuth, async (req, res) => {
    try {
      const userId = Number(req.params.id);
      const requesterId = (req as any).userId;
      if (Number.isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user id" });
      }
      if (userId !== requesterId) {
        return res.status(403).json({ message: "Not authorized to delete this user" });
      }
      await storage.deleteUserCascade(userId);
      req.session.destroy(() => {});
      res.clearCookie("connect.sid");
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // -- Projects --
  app.get(api.projects.list.path, async (req, res) => {
    const projects = await storage.getProjects();
    res.json(projects);
  });

  app.get(api.projects.get.path, async (req, res) => {
    const project = await storage.getProject(Number(req.params.id));
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json(project);
  });

  app.post(api.projects.create.path, async (req, res) => {
    try {
      const input = api.projects.create.input.parse(req.body);
      const project = await storage.createProject(input);
      res.status(201).json(project);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.put(api.projects.update.path, async (req, res) => {
    try {
      const input = api.projects.update.input.parse(req.body);
      const project = await storage.updateProject(Number(req.params.id), input);
      if (!project) return res.status(404).json({ message: "Project not found" });
      res.json(project);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.delete(api.projects.delete.path, async (req, res) => {
    await storage.deleteProject(Number(req.params.id));
    res.status(204).send();
  });


  // -- Tasks --
  app.get(api.tasks.list.path, async (req, res) => {
    const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;
    const tasks = await storage.getTasks(projectId);
    res.json(tasks);
  });

  app.post(api.tasks.create.path, async (req, res) => {
    try {
      const input = api.tasks.create.input.parse(req.body);
      const task = await storage.createTask(input);
      res.status(201).json(task);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.put(api.tasks.update.path, async (req, res) => {
    try {
      const input = api.tasks.update.input.parse(req.body);
      const task = await storage.updateTask(Number(req.params.id), input);
      if (!task) return res.status(404).json({ message: "Task not found" });
      res.json(task);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.delete(api.tasks.delete.path, async (req, res) => {
    await storage.deleteTask(Number(req.params.id));
    res.status(204).send();
  });


  // -- Notes / SOPs / Emails --
  app.get(api.notes.list.path, async (req, res) => {
    const type = req.query.type as string | undefined;
    const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;
    const notesList = await storage.getNotes(type, projectId);
    
    // Decrypt content for the client
    const decryptedNotes = notesList.map(note => {
      try {
        const decrypted = decrypt(note.content);
        return { ...note, content: decrypted };
      } catch (e) {
        // Fallback for unencrypted legacy data
        return note;
      }
    });
    
    res.json(decryptedNotes);
  });

  app.post(api.notes.create.path, async (req, res) => {
    try {
      const input = api.notes.create.input.parse(req.body);
      
      // Encrypt sensitive content before storing
      const encryptedContent = encrypt(input.content);
      const signature = sign(encryptedContent);
      
      const note = await storage.createNote({
        ...input,
        content: encryptedContent,
        metadata: { ...(input.metadata as object || {}), signature }
      });
      try {
        const decrypted = decrypt(note.content);
        res.status(201).json({ ...note, content: decrypted });
      } catch (e) {
        res.status(201).json(note);
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.put(api.notes.update.path, async (req, res) => {
    try {
      const input = api.notes.update.input.parse(req.body);
      
      let updateData = { ...input };
      if (input.content) {
        const encryptedContent = encrypt(input.content);
        const signature = sign(encryptedContent);
        updateData.content = encryptedContent;
        updateData.metadata = { ...(input.metadata as object || {}), signature };
      }

      const note = await storage.updateNote(Number(req.params.id), updateData);
      if (!note) return res.status(404).json({ message: "Note not found" });
      
      // Decrypt for response
      try {
        const decrypted = decrypt(note.content);
        res.json({ ...note, content: decrypted });
      } catch (e) {
        res.json(note);
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.delete(api.notes.delete.path, async (req, res) => {
    await storage.deleteNote(Number(req.params.id));
    res.status(204).send();
  });


  // -- AI Endpoints --
  app.post(api.ai.assistant.path, async (req, res) => {
    try {
      const { messages } = api.ai.assistant.input.parse(req.body);
      const systemPrompt =
        "You are Express AI, a helpful assistant for managing projects, notes, SOPs, and emails. Be concise, accurate, and ask clarifying questions when needed.";

      const filtered = messages.filter((message) => message.role !== "system");
      const recent = filtered.slice(-20);

      const reply = await llamaChatCompletion(
        [{ role: "system", content: systemPrompt }, ...recent],
        { temperature: 0.4 }
      );

      res.json({ reply });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.post(api.ai.generateSop.path, async (req, res) => {
    try {
      const { topic, context } = api.ai.generateSop.input.parse(req.body);
      
      const systemPrompt = `You are an expert Standard Operating Procedure (SOP) writer. 
      Generate a comprehensive SOP on the requested topic. 
      Structure it with a Title, Objective, Scope, Procedures, and any relevant warnings.
      Use Markdown formatting.`;
      
      const userPrompt = `Topic: ${topic}\n${context ? `Additional Context: ${context}` : ''}`;
      
      const content = (await llamaChatCompletion(
        [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        { temperature: 0.2 }
      )) || "Failed to generate SOP";
      
      // Basic conflict check during generation against all existing SOPs
      const sops = await storage.getNotes("sop");
      const conflicts: string[] = [];
      
      if (sops.length > 0) {
        const decryptedSops = sops.map((sop) => {
          try {
            return { ...sop, content: decrypt(sop.content) };
          } catch (e) {
            return sop;
          }
        });
        const checkPrompt = `You are a compliance officer. 
        Review the new SOP and check if it conflicts with any existing SOPs.
        If there are conflicts, list them explicitly. If none, return a JSON array with an empty array.
        Respond ONLY with a JSON array of strings, where each string describes a conflict.
        
        New SOP:
        ${content}
        
        Existing SOPs:
        ${decryptedSops.map(s => `Title: ${s.title}\nContent: ${s.content}`).join('\n\n')}`;
        
        const conflictText = await llamaChatCompletion(
          [
            { role: "system", content: "Respond ONLY with a JSON array of strings describing conflicts. If no conflicts, respond with []." },
            { role: "user", content: checkPrompt },
          ],
          { temperature: 0 }
        );
        
        try {
          // Parse as text expecting an array or an object
          const raw = conflictText || "[]";
          let parsed;
          if (raw.trim().startsWith('{')) {
             const obj = JSON.parse(raw);
             parsed = obj.conflicts || Object.values(obj)[0] || [];
          } else {
             parsed = JSON.parse(raw);
          }
          if (Array.isArray(parsed)) {
            conflicts.push(...parsed);
          }
        } catch (e) {
          console.error("Failed to parse conflicts JSON", e);
        }
      }

      res.json({ content, conflicts });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error(err);
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.post(api.ai.draftEmail.path, async (req, res) => {
    try {
      const { subject, keyPoints } = api.ai.draftEmail.input.parse(req.body);
      
      const content = await llamaChatCompletion(
        [
          { role: "system", content: "You are a professional assistant who drafts clean, clear, and polite emails. Generate only the email body based on the subject and key points. Do not include subject line in the response." },
          { role: "user", content: `Subject: ${subject}\nKey Points:\n${keyPoints}` },
        ],
        { temperature: 0.4 }
      );
      res.json({ content });
    } catch (err) {
      res.status(400).json({ message: "Bad request" });
    }
  });

  app.post(api.ai.checkConflicts.path, async (req, res) => {
    try {
      const { content } = api.ai.checkConflicts.input.parse(req.body);
      
      const sops = await storage.getNotes("sop");
      if (sops.length === 0) {
        return res.json({ conflicts: [] });
      }
      const decryptedSops = sops.map((sop) => {
        try {
          return { ...sop, content: decrypt(sop.content) };
        } catch (e) {
          return sop;
        }
      });

      const checkPrompt = `You are a compliance officer. 
        Review the provided text and check if it conflicts with any existing company policies/SOPs.
        If there are conflicts, list them explicitly.
        
        Text to check:
        ${content}
        
        Existing SOPs:
        ${decryptedSops.map(s => `Title: ${s.title}\nContent: ${s.content}`).join('\n\n')}`;
        
      const conflictText = await llamaChatCompletion(
        [
          { role: "system", content: "Respond ONLY with a JSON object containing a 'conflicts' array of strings. If no conflicts, the array should be empty. e.g. {\"conflicts\": []}" },
          { role: "user", content: checkPrompt },
        ],
        { temperature: 0 }
      );
      
      let conflicts: string[] = [];
      try {
        const parsed = JSON.parse(conflictText || '{"conflicts": []}');
        if (Array.isArray(parsed.conflicts)) {
          conflicts = parsed.conflicts;
        }
      } catch (e) {
        console.error("Failed to parse conflicts JSON", e);
      }

      res.json({ conflicts });
    } catch (err) {
      res.status(400).json({ message: "Bad request" });
    }
  });

  
  // -- User Code Management --
  app.post("/api/users/code/reset", async (req, res) => {
    try {
      const { userId } = req.body;
      const newCode = generateCode();
      const user = await storage.updateUserCode(userId, newCode);
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json({ code: user.code });
    } catch (err) {
      res.status(500).json({ message: "Failed to reset code" });
    }
  });

  app.get("/api/users/:userId/code", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      if (Number.isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user id" });
      }
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json({ code: user.code });
    } catch (err) {
      res.status(500).json({ message: "Failed to get code" });
    }
  });

  // -- Team Management --
  app.get("/api/teams", requireAuth, async (req, res) => {
    try {
      const managerIdRaw = req.query.managerId as string | undefined;
      const managerId = managerIdRaw ? Number(managerIdRaw) : NaN;
      const requesterId = (req as any).userId;
      if (!managerIdRaw || Number.isNaN(managerId)) {
        return res.status(400).json({ message: "managerId is required" });
      }
      if (managerId !== requesterId) {
        return res.status(403).json({ message: "Not authorized to view these teams" });
      }
      const teams = await storage.getTeamsByManager(requesterId);
      res.json(teams);
    } catch (err) {
      res.status(500).json({ message: "Failed to get teams" });
    }
  });

  app.post("/api/teams", requireAuth, async (req, res) => {
    try {
      const { name } = req.body;
      const managerId = (req as any).userId;
      const user = await storage.getUser(managerId);
      if (!user?.isManager) {
        return res.status(403).json({ message: "Only managers can create teams" });
      }
      const team = await storage.createTeam({ name, managerId });
      res.status(201).json(team);
    } catch (err) {
      res.status(500).json({ message: "Failed to create team" });
    }
  });

  app.post("/api/teams/add-member", requireAuth, async (req, res) => {
    try {
      const { teamId, userCode } = req.body;
      const requesterId = (req as any).userId;
      const team = await storage.getTeam(Number(teamId));
      if (!team) return res.status(404).json({ message: "Team not found" });
      if (team.managerId !== requesterId) {
        return res.status(403).json({ message: "Not authorized to add members to this team" });
      }
      const user = await storage.getUserByCode(userCode);
      if (!user) return res.status(404).json({ message: "User code not found" });
      
      const member = await storage.addTeamMember({ teamId, userId: user.id });
      res.status(201).json(member);
    } catch (err) {
      res.status(500).json({ message: "Failed to add team member" });
    }
  });

  app.get("/api/teams/:teamId/members", requireAuth, async (req, res) => {
    try {
      const teamId = Number(req.params.teamId);
      const requesterId = (req as any).userId;
      const team = await storage.getTeam(teamId);
      if (!team) return res.status(404).json({ message: "Team not found" });
      if (team.managerId !== requesterId) {
        return res.status(403).json({ message: "Not authorized to view members of this team" });
      }
      const members = await storage.getTeamMembers(teamId);
      res.json(members);
    } catch (err) {
      res.status(500).json({ message: "Failed to get team members" });
    }
  });

  app.patch("/api/teams/:teamId/members/:userId/role", requireAuth, async (req, res) => {
    try {
      const teamId = Number(req.params.teamId);
      const userId = Number(req.params.userId);
      if (Number.isNaN(teamId) || Number.isNaN(userId)) {
        return res.status(400).json({ message: "Invalid teamId or userId" });
      }

      const { role } = z.object({ role: z.string().min(1).max(50) }).parse(req.body);
      const team = await storage.getTeam(teamId);
      if (!team) return res.status(404).json({ message: "Team not found" });

      const requesterId = (req as any).userId;
      if (team.managerId !== requesterId) {
        return res.status(403).json({ message: "Not authorized to update roles for this team" });
      }

      const updated = await storage.updateTeamMemberRole(teamId, userId, role.trim());
      if (!updated) return res.status(404).json({ message: "Team member not found" });

      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Failed to update member role" });
    }
  });

  app.delete("/api/teams/:teamId/members/:userId", requireAuth, async (req, res) => {
    try {
      const teamId = Number(req.params.teamId);
      const userId = Number(req.params.userId);
      const requesterId = (req as any).userId;
      if (Number.isNaN(teamId) || Number.isNaN(userId)) {
        return res.status(400).json({ message: "Invalid teamId or userId" });
      }
      const team = await storage.getTeam(teamId);
      if (!team) return res.status(404).json({ message: "Team not found" });
      if (team.managerId !== requesterId) {
        return res.status(403).json({ message: "Not authorized to remove members from this team" });
      }
      await storage.removeTeamMember(teamId, userId);
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ message: "Failed to remove team member" });
    }
  });

  return httpServer;
}
