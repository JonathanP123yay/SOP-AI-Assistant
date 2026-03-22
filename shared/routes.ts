import { z } from 'zod';
import {
  insertProjectSchema,
  insertTaskSchema,
  insertNoteSchema,
  insertTeamSchema,
  projects,
  tasks,
  notes,
  teams,
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  projects: {
    list: {
      method: 'GET' as const,
      path: '/api/projects' as const,
      responses: {
        200: z.array(z.custom<typeof projects.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/projects/:id' as const,
      responses: {
        200: z.custom<typeof projects.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/projects' as const,
      input: insertProjectSchema,
      responses: {
        201: z.custom<typeof projects.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/projects/:id' as const,
      input: insertProjectSchema.partial(),
      responses: {
        200: z.custom<typeof projects.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/projects/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  tasks: {
    list: {
      method: 'GET' as const,
      path: '/api/tasks' as const,
      input: z.object({ projectId: z.string().optional() }).optional(),
      responses: {
        200: z.array(z.custom<typeof tasks.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tasks' as const,
      input: insertTaskSchema,
      responses: {
        201: z.custom<typeof tasks.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/tasks/:id' as const,
      input: insertTaskSchema.partial(),
      responses: {
        200: z.custom<typeof tasks.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/tasks/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  teams: {
    list: {
      method: 'GET' as const,
      path: '/api/teams' as const,
      input: z.object({ managerId: z.string() }).optional(),
      responses: {
        200: z.array(z.custom<typeof teams.$inferSelect>()),
        400: errorSchemas.validation,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/teams' as const,
      input: insertTeamSchema,
      responses: {
        201: z.custom<typeof teams.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    addMember: {
      method: 'POST' as const,
      path: '/api/teams/add-member' as const,
      input: z.object({ teamId: z.number(), userCode: z.string() }),
      responses: {
        201: z.custom<any>(),
        400: errorSchemas.validation,
      },
    },
    members: {
      method: 'GET' as const,
      path: '/api/teams/:teamId/members' as const,
      responses: {
        200: z.array(z.custom<any>()),
        400: errorSchemas.validation,
      },
    },
    updateMemberRole: {
      method: 'PATCH' as const,
      path: '/api/teams/:teamId/members/:userId/role' as const,
      input: z.object({ role: z.string() }),
      responses: {
        200: z.custom<any>(),
        400: errorSchemas.validation,
      },
    },
    removeMember: {
      method: 'DELETE' as const,
      path: '/api/teams/:teamId/members/:userId' as const,
      responses: {
        204: z.void(),
        400: errorSchemas.validation,
      },
    },
  },
  notes: {
    list: {
      method: 'GET' as const,
      path: '/api/notes' as const,
      input: z.object({ type: z.string().optional(), projectId: z.string().optional() }).optional(),
      responses: {
        200: z.array(z.custom<typeof notes.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/notes' as const,
      input: insertNoteSchema,
      responses: {
        201: z.custom<typeof notes.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/notes/:id' as const,
      input: insertNoteSchema.partial(),
      responses: {
        200: z.custom<typeof notes.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/notes/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  ai: {
    assistant: {
      method: 'POST' as const,
      path: '/api/ai/assistant' as const,
      input: z.object({
        messages: z.array(
          z.object({
            role: z.enum(['system', 'user', 'assistant']),
            content: z.string(),
          }),
        ),
      }),
      responses: {
        200: z.object({ reply: z.string() }),
        400: errorSchemas.validation,
      },
    },
    generateSop: {
      method: 'POST' as const,
      path: '/api/ai/generate-sop' as const,
      input: z.object({ topic: z.string(), context: z.string().optional() }),
      responses: {
        200: z.object({ content: z.string(), conflicts: z.array(z.string()).optional() }),
        400: errorSchemas.validation,
      },
    },
    draftEmail: {
      method: 'POST' as const,
      path: '/api/ai/draft-email' as const,
      input: z.object({ subject: z.string(), keyPoints: z.string() }),
      responses: {
        200: z.object({ content: z.string() }),
        400: errorSchemas.validation,
      },
    },
    checkConflicts: {
      method: 'POST' as const,
      path: '/api/ai/check-conflicts' as const,
      input: z.object({ content: z.string() }),
      responses: {
        200: z.object({ conflicts: z.array(z.string()) }),
        400: errorSchemas.validation,
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
