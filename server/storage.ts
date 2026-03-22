import { projects, tasks, notes, users, teams, teamMembers } from "@shared/schema";
import type { 
  Project, InsertProject, UpdateProjectRequest,
  Task, InsertTask, UpdateTaskRequest,
  Note, InsertNote, UpdateNoteRequest,
  User, InsertUser, Team, InsertTeam, TeamMember, InsertTeamMember
} from "@shared/schema";
import { db } from "./db";
import { eq, and, inArray } from "drizzle-orm";

export interface IStorage {
  // Users
  createUser(user: InsertUser): Promise<User>;
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByCode(code: string): Promise<User | undefined>;
  updateUserCode(userId: number, newCode: string): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;
  deleteUserCascade(id: number): Promise<void>;

  // Teams
  createTeam(team: InsertTeam): Promise<Team>;
  getTeam(id: number): Promise<Team | undefined>;
  getTeamsByManager(managerId: number): Promise<Team[]>;
  addTeamMember(teamMember: InsertTeamMember): Promise<TeamMember>;
  getTeamMembers(teamId: number): Promise<(TeamMember & { user: User })[]>;
  removeTeamMember(teamId: number, userId: number): Promise<void>;
  updateTeamMemberRole(teamId: number, userId: number, role: string): Promise<TeamMember | undefined>;

  // Projects
  getProjects(): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, project: UpdateProjectRequest): Promise<Project | undefined>;
  deleteProject(id: number): Promise<void>;

  // Tasks
  getTasks(projectId?: number): Promise<Task[]>;
  getTask(id: number): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, task: UpdateTaskRequest): Promise<Task | undefined>;
  deleteTask(id: number): Promise<void>;

  // Notes
  getNotes(type?: string, projectId?: number): Promise<Note[]>;
  getNote(id: number): Promise<Note | undefined>;
  createNote(note: InsertNote): Promise<Note>;
  updateNote(id: number, note: UpdateNoteRequest): Promise<Note | undefined>;
  deleteNote(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByCode(code: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.code, code));
    return user || undefined;
  }

  async updateUserCode(userId: number, newCode: string): Promise<User | undefined> {
    const [updated] = await db.update(users).set({ code: newCode }).where(eq(users.id, userId)).returning();
    return updated || undefined;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async deleteUserCascade(id: number): Promise<void> {
    const managedTeams = await db.select({ id: teams.id }).from(teams).where(eq(teams.managerId, id));
    const teamIds = managedTeams.map((team) => team.id);

    if (teamIds.length > 0) {
      const projectRows = await db
        .select({ id: projects.id })
        .from(projects)
        .where(inArray(projects.teamId, teamIds));
      const projectIds = projectRows.map((project) => project.id);

      if (projectIds.length > 0) {
        await db.delete(tasks).where(inArray(tasks.projectId, projectIds));
        await db.delete(notes).where(inArray(notes.projectId, projectIds));
        await db.delete(projects).where(inArray(projects.id, projectIds));
      }

      await db.delete(teamMembers).where(inArray(teamMembers.teamId, teamIds));
      await db.delete(teams).where(inArray(teams.id, teamIds));
    }

    await db.delete(teamMembers).where(eq(teamMembers.userId, id));
    await db.delete(users).where(eq(users.id, id));
  }

  // Teams
  async createTeam(team: InsertTeam): Promise<Team> {
    const [newTeam] = await db.insert(teams).values(team).returning();
    return newTeam;
  }

  async getTeam(id: number): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(eq(teams.id, id));
    return team || undefined;
  }

  async getTeamsByManager(managerId: number): Promise<Team[]> {
    return await db.select().from(teams).where(eq(teams.managerId, managerId));
  }

  async addTeamMember(teamMember: InsertTeamMember): Promise<TeamMember> {
    const [member] = await db.insert(teamMembers).values(teamMember).returning();
    return member;
  }

  async getTeamMembers(teamId: number): Promise<(TeamMember & { user: User })[]> {
    const members = await db.select().from(teamMembers).where(eq(teamMembers.teamId, teamId));
    const result: (TeamMember & { user: User })[] = [];
    for (const member of members) {
      const user = await this.getUser(member.userId);
      if (user) result.push({ ...member, user });
    }
    return result;
  }

  async removeTeamMember(teamId: number, userId: number): Promise<void> {
    await db.delete(teamMembers).where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)));
  }

  async updateTeamMemberRole(teamId: number, userId: number, role: string): Promise<TeamMember | undefined> {
    const [updated] = await db
      .update(teamMembers)
      .set({ role })
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))
      .returning();
    return updated || undefined;
  }

  // Projects
  async getProjects(): Promise<Project[]> {
    return await db.select().from(projects);
  }
  
  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project || undefined;
  }
  
  async createProject(project: InsertProject): Promise<Project> {
    const [newProject] = await db.insert(projects).values(project).returning();
    return newProject;
  }
  
  async updateProject(id: number, update: UpdateProjectRequest): Promise<Project | undefined> {
    const [updated] = await db.update(projects).set(update).where(eq(projects.id, id)).returning();
    return updated || undefined;
  }
  
  async deleteProject(id: number): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  // Tasks
  async getTasks(projectId?: number): Promise<Task[]> {
    let query = db.select().from(tasks);
    if (projectId) {
      query = query.where(eq(tasks.projectId, projectId)) as any;
    }
    return await query;
  }

  async getTask(id: number): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task || undefined;
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(tasks).values(task).returning();
    return newTask;
  }

  async updateTask(id: number, update: UpdateTaskRequest): Promise<Task | undefined> {
    const [updated] = await db.update(tasks).set(update).where(eq(tasks.id, id)).returning();
    return updated || undefined;
  }

  async deleteTask(id: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  // Notes
  async getNotes(type?: string, projectId?: number): Promise<Note[]> {
    let query = db.select().from(notes);
    
    const conditions = [];
    if (type) conditions.push(eq(notes.type, type));
    if (projectId) conditions.push(eq(notes.projectId, projectId));
    
    if (conditions.length > 0) {
      if (conditions.length === 1) {
        query = query.where(conditions[0]) as any;
      } else {
        // Just chaining where conceptually acts as AND for drizzle if we don't use and() 
        // We'll use multiple wheres or just manually check
        let q = query as any;
        for (const cond of conditions) {
          q = q.where(cond);
        }
        query = q;
      }
    }
    return await query;
  }

  async getNote(id: number): Promise<Note | undefined> {
    const [note] = await db.select().from(notes).where(eq(notes.id, id));
    return note || undefined;
  }

  async createNote(note: InsertNote): Promise<Note> {
    const [newNote] = await db.insert(notes).values(note).returning();
    return newNote;
  }

  async updateNote(id: number, update: UpdateNoteRequest): Promise<Note | undefined> {
    const [updated] = await db.update(notes).set({
      ...update,
      updatedAt: new Date()
    }).where(eq(notes.id, id)).returning();
    return updated || undefined;
  }

  async deleteNote(id: number): Promise<void> {
    await db.delete(notes).where(eq(notes.id, id));
  }
}

export const storage = new DatabaseStorage();
