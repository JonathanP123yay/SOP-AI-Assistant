import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

export function useGenerateSop() {
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.ai.generateSop.input>) => {
      const validated = api.ai.generateSop.input.parse(data);
      const res = await fetch(api.ai.generateSop.path, {
        method: api.ai.generateSop.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to generate SOP");
      }
      return api.ai.generateSop.responses[200].parse(await res.json());
    },
    onError: (error) => {
      toast({ title: "Generation Failed", description: error.message, variant: "destructive" });
    }
  });
}

export function useDraftEmail() {
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.ai.draftEmail.input>) => {
      const validated = api.ai.draftEmail.input.parse(data);
      const res = await fetch(api.ai.draftEmail.path, {
        method: api.ai.draftEmail.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to draft email");
      }
      return api.ai.draftEmail.responses[200].parse(await res.json());
    },
    onError: (error) => {
      toast({ title: "Drafting Failed", description: error.message, variant: "destructive" });
    }
  });
}

export function useCheckConflicts() {
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.ai.checkConflicts.input>) => {
      const validated = api.ai.checkConflicts.input.parse(data);
      const res = await fetch(api.ai.checkConflicts.path, {
        method: api.ai.checkConflicts.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to check conflicts");
      }
      return api.ai.checkConflicts.responses[200].parse(await res.json());
    },
  });
}

export function useAssistant() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: z.infer<typeof api.ai.assistant.input>) => {
      const validated = api.ai.assistant.input.parse(data);
      const res = await fetch(api.ai.assistant.path, {
        method: api.ai.assistant.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to reach assistant");
      }
      return api.ai.assistant.responses[200].parse(await res.json());
    },
    onError: (error) => {
      toast({ title: "Assistant error", description: error.message, variant: "destructive" });
    },
  });
}
