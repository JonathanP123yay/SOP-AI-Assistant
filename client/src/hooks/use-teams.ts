import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { InsertTeam } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useTeams(managerId?: number, enabled = true) {
  return useQuery({
    queryKey: [api.teams.list.path, managerId],
    queryFn: async () => {
      if (!managerId) return [];
      const params = new URLSearchParams({ managerId: managerId.toString() });
      const url = `${api.teams.list.path}?${params.toString()}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch teams");
      return api.teams.list.responses[200].parse(await res.json());
    },
    enabled: enabled && !!managerId,
  });
}

export function useCreateTeam() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertTeam) => {
      const validated = api.teams.create.input.parse(data);
      const res = await fetch(api.teams.create.path, {
        method: api.teams.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create team");
      return api.teams.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.teams.list.path] });
      toast({ title: "Team created" });
    },
    onError: (error) => {
      toast({ title: "Error creating team", description: error.message, variant: "destructive" });
    },
  });
}

export function useTeamMembers(teamId?: number) {
  return useQuery({
    queryKey: [api.teams.members.path, teamId],
    queryFn: async () => {
      if (!teamId) return [];
      const url = buildUrl(api.teams.members.path, { teamId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch team members");
      return api.teams.members.responses[200].parse(await res.json());
    },
    enabled: !!teamId,
  });
}

export function useAddTeamMember() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { teamId: number; userCode: string }) => {
      const validated = api.teams.addMember.input.parse(data);
      const res = await fetch(api.teams.addMember.path, {
        method: api.teams.addMember.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to add member");
      }
      return api.teams.addMember.responses[201].parse(await res.json());
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.teams.members.path, variables.teamId] });
      toast({ title: "Member added" });
    },
    onError: (error) => {
      toast({ title: "Error adding member", description: error.message, variant: "destructive" });
    },
  });
}

export function useRemoveTeamMember() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { teamId: number; userId: number }) => {
      const url = buildUrl(api.teams.removeMember.path, {
        teamId: data.teamId,
        userId: data.userId,
      });
      const res = await fetch(url, {
        method: api.teams.removeMember.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to remove member");
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.teams.members.path, variables.teamId] });
      toast({ title: "Member removed" });
    },
    onError: (error) => {
      toast({ title: "Error removing member", description: error.message, variant: "destructive" });
    },
  });
}

export function useUpdateTeamMemberRole() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { teamId: number; userId: number; role: string }) => {
      const validated = api.teams.updateMemberRole.input.parse({ role: data.role });
      const url = buildUrl(api.teams.updateMemberRole.path, {
        teamId: data.teamId,
        userId: data.userId,
      });
      const res = await fetch(url, {
        method: api.teams.updateMemberRole.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to update role");
      }
      return api.teams.updateMemberRole.responses[200].parse(await res.json());
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.teams.members.path, variables.teamId] });
      toast({ title: "Role updated" });
    },
    onError: (error) => {
      toast({ title: "Error updating role", description: error.message, variant: "destructive" });
    },
  });
}
