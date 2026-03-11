import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import crypto from "crypto";

function generateCode(): string {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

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
      res.status(201).json(note);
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
  app.post(api.ai.generateSop.path, async (req, res) => {
    try {
      const { topic, context } = api.ai.generateSop.input.parse(req.body);
      
      const systemPrompt = `You are an expert Standard Operating Procedure (SOP) writer. 
      Generate a comprehensive SOP on the requested topic. 
      Structure it with a Title, Objective, Scope, Procedures, and any relevant warnings.
      Use Markdown formatting.`;
      
      const userPrompt = `Topic: ${topic}\n${context ? `Additional Context: ${context}` : ''}`;
      
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      });

      const content = response.choices[0]?.message.content || "Failed to generate SOP";
      
      // Basic conflict check during generation against all existing SOPs
      const sops = await storage.getNotes("sop");
      const conflicts: string[] = [];
      
      if (sops.length > 0) {
        const checkPrompt = `You are a compliance officer. 
        Review the new SOP and check if it conflicts with any existing SOPs.
        If there are conflicts, list them explicitly. If none, return a JSON array with an empty array.
        Respond ONLY with a JSON array of strings, where each string describes a conflict.
        
        New SOP:
        ${content}
        
        Existing SOPs:
        ${sops.map(s => `Title: ${s.title}\nContent: ${s.content}`).join('\n\n')}`;
        
        const conflictResponse = await openai.chat.completions.create({
          model: "gpt-5.1",
          messages: [
            { role: "system", content: "Respond ONLY with a JSON array of strings describing conflicts. If no conflicts, respond with []." },
            { role: "user", content: checkPrompt }
          ],
          response_format: { type: "json_object" } // Using json_object might need an object wrapping, let's just parse text
        });
        
        try {
          // Parse as text expecting an array or an object
          const raw = conflictResponse.choices[0]?.message.content || "[]";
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
      
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: "You are a professional assistant who drafts clean, clear, and polite emails. Generate only the email body based on the subject and key points. Do not include subject line in the response." },
          { role: "user", content: `Subject: ${subject}\nKey Points:\n${keyPoints}` }
        ]
      });

      const content = response.choices[0]?.message.content || "";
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

      const checkPrompt = `You are a compliance officer. 
        Review the provided text and check if it conflicts with any existing company policies/SOPs.
        If there are conflicts, list them explicitly.
        
        Text to check:
        ${content}
        
        Existing SOPs:
        ${sops.map(s => `Title: ${s.title}\nContent: ${s.content}`).join('\n\n')}`;
        
      const conflictResponse = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: "Respond ONLY with a JSON object containing a 'conflicts' array of strings. If no conflicts, the array should be empty. e.g. {\"conflicts\": []}" },
          { role: "user", content: checkPrompt }
        ],
        response_format: { type: "json_object" }
      });
      
      let conflicts: string[] = [];
      try {
        const parsed = JSON.parse(conflictResponse.choices[0]?.message.content || '{"conflicts": []}');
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

  
  // Seed initial data if none exists
  storage.getProjects().then(async (projects) => {
    if (projects.length === 0) {
      const project = await storage.createProject({
        name: "General Operations",
        description: "Company-wide operations and task management",
      });
      
      await storage.createTask({
        title: "Review new SOP templates",
        description: "Check the AI generated SOP formats",
        status: "todo",
        priority: "high",
        projectId: project.id
      });
      
      await storage.createNote({
        type: "sop",
        title: "Remote Work Policy",
        content: "# Remote Work Policy\n\nAll employees are allowed to work remotely 2 days a week. Core hours are 10 AM to 3 PM EST.",
        projectId: project.id
      });
    }
  }).catch(console.error);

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
      const user = await storage.getUserByCode("");
      res.json({ code: user?.code || "" });
    } catch (err) {
      res.status(500).json({ message: "Failed to get code" });
    }
  });

  // -- Team Management --
  app.post("/api/teams", async (req, res) => {
    try {
      const { name, managerId } = req.body;
      const team = await storage.createTeam({ name, managerId: managerId || 1 });
      res.status(201).json(team);
    } catch (err) {
      res.status(500).json({ message: "Failed to create team" });
    }
  });

  app.post("/api/teams/add-member", async (req, res) => {
    try {
      const { teamId, userCode } = req.body;
      const user = await storage.getUserByCode(userCode);
      if (!user) return res.status(404).json({ message: "User code not found" });
      
      const member = await storage.addTeamMember({ teamId, userId: user.id });
      res.status(201).json(member);
    } catch (err) {
      res.status(500).json({ message: "Failed to add team member" });
    }
  });

  app.get("/api/teams/:teamId/members", async (req, res) => {
    try {
      const members = await storage.getTeamMembers(Number(req.params.teamId));
      res.json(members);
    } catch (err) {
      res.status(500).json({ message: "Failed to get team members" });
    }
  });

  return httpServer;
}