import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useUser } from "@/hooks/use-user";
import {
  useAddTeamMember,
  useCreateTeam,
  useRemoveTeamMember,
  useTeamMembers,
  useTeams,
  useUpdateTeamMemberRole,
} from "@/hooks/use-teams";
import { Building2, Plus, Users, UserPlus, Trash2, ArrowLeft, Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export default function Teams() {
  const { user } = useUser();
  const isManager = !!user?.isManager;

  const { data: teams, isLoading } = useTeams(user?.id, isManager);
  const createTeam = useCreateTeam();
  const addMember = useAddTeamMember();
  const removeMember = useRemoveTeamMember();
  const updateRole = useUpdateTeamMemberRole();

  const [isOpen, setIsOpen] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [roleEdits, setRoleEdits] = useState<Record<number, string>>({});

  const selectedTeam = useMemo(
    () => teams?.find((team) => team.id === selectedTeamId) ?? teams?.[0] ?? null,
    [teams, selectedTeamId]
  );

  useEffect(() => {
    if (!selectedTeamId && teams?.length) {
      setSelectedTeamId(teams[0].id);
    }
  }, [teams, selectedTeamId]);

  useEffect(() => {
    setRoleEdits({});
  }, [selectedTeam?.id]);

  const { data: members, isLoading: isMembersLoading } = useTeamMembers(selectedTeam?.id);

  const handleCreateTeam = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!teamName.trim() || !user?.id) return;
    const created = await createTeam.mutateAsync({ name: teamName, managerId: user.id });
    setTeamName("");
    setIsOpen(false);
    setSelectedTeamId(created.id);
  };

  const handleAddMember = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedTeam?.id || !inviteCode.trim()) return;
    await addMember.mutateAsync({ teamId: selectedTeam.id, userCode: inviteCode.trim() });
    setInviteCode("");
  };

  if (!isManager) {
    return (
      <Layout>
        <div className="space-y-4">
          <h1 className="text-3xl font-display font-bold">Teams</h1>
          <Card className="p-6 text-sm text-muted-foreground">
            Only managers can access team management.
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col md:flex-row h-[calc(100vh-6rem)] gap-4 md:gap-6 animate-in fade-in duration-500">
        <div className={`${selectedTeam ? "hidden md:flex" : "flex"} flex-col w-full md:w-1/3 md:min-w-[280px] md:border-r md:border-border/50 md:pr-6`}>
          <div className="flex items-center justify-between mb-4 md:mb-6 shrink-0">
            <div>
              <h1 className="text-2xl font-display font-bold">Teams</h1>
              <p className="text-sm text-muted-foreground">Manage squads and membership</p>
            </div>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button size="icon" className="h-8 w-8 shadow-sm" data-testid="button-new-team">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[calc(100vw-2rem)] max-w-[480px] rounded-xl">
                <DialogHeader>
                  <DialogTitle>Create Team</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateTeam} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Team name</label>
                    <Input
                      placeholder="E.g. Operations"
                      value={teamName}
                      onChange={(event) => setTeamName(event.target.value)}
                      required
                      data-testid="input-team-name"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={createTeam.isPending}>
                    {createTeam.isPending ? "Creating..." : "Create Team"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {isLoading ? (
              [1, 2, 3].map((i) => <div key={i} className="h-20 bg-muted/50 rounded-lg animate-pulse" />)
            ) : teams?.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground text-sm">
                <Building2 className="h-10 w-10 mx-auto mb-3 opacity-30" />
                No teams yet. Create one to get started.
              </div>
            ) : (
              teams?.map((team) => (
                <div
                  key={team.id}
                  onClick={() => setSelectedTeamId(team.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 active:scale-[0.98] ${selectedTeam?.id === team.id ? "bg-primary/5 border-primary/30 shadow-sm" : "bg-card hover:border-primary/20 hover:shadow-sm"}`}
                  data-testid={`card-team-${team.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{team.name}</h3>
                      <p className="text-xs text-muted-foreground">Team ID: {team.id}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={`${selectedTeam ? "flex" : "hidden md:flex"} flex-1 flex-col overflow-hidden bg-card rounded-2xl border shadow-sm`}>
          {selectedTeam ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex items-center gap-3 p-4 border-b md:hidden shrink-0">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedTeamId(null)}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <span className="font-semibold truncate flex-1">{selectedTeam.name}</span>
              </div>

              <div className="p-6 md:p-8 flex flex-col gap-6 overflow-y-auto">
                <div>
                  <h2 className="text-3xl font-display font-bold">{selectedTeam.name}</h2>
                  <p className="text-sm text-muted-foreground">Add members using their auth code.</p>
                </div>

                <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-3">
                  <Input
                    placeholder="User auth code"
                    value={inviteCode}
                    onChange={(event) => setInviteCode(event.target.value)}
                    className="sm:max-w-xs"
                    data-testid="input-member-code"
                  />
                  <Button type="submit" disabled={addMember.isPending}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    {addMember.isPending ? "Adding..." : "Add Member"}
                  </Button>
                </form>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Members</h3>
                    <span className="text-xs text-muted-foreground">{members?.length ?? 0} total</span>
                  </div>

                  {isMembersLoading ? (
                    [1, 2].map((i) => <div key={i} className="h-16 rounded-lg bg-muted/50 animate-pulse" />)
                  ) : members?.length === 0 ? (
                    <Card className="p-6 text-sm text-muted-foreground">
                      No members yet. Invite someone with their auth code.
                    </Card>
                  ) : (
                    <div className="space-y-2">
                      {members?.map((member: any) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-4 rounded-lg border bg-background px-4 py-3"
                        >
                          <div>
                            <p className="font-medium">{member.user?.name ?? "Unknown"}</p>
                            <p className="text-xs text-muted-foreground">{member.user?.email ?? "No email"}</p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <Input
                                value={roleEdits[member.id] ?? member.role ?? "member"}
                                onChange={(event) =>
                                  setRoleEdits((prev) => ({ ...prev, [member.id]: event.target.value }))
                                }
                                className="h-9 max-w-[160px] text-xs"
                                placeholder="Role"
                                data-testid={`input-member-role-${member.id}`}
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const roleValue = (roleEdits[member.id] ?? member.role ?? "member").trim();
                                  if (!roleValue || !selectedTeam?.id) return;
                                  updateRole.mutate({
                                    teamId: selectedTeam.id,
                                    userId: member.user?.id ?? member.userId,
                                    role: roleValue,
                                  });
                                }}
                                disabled={
                                  updateRole.isPending ||
                                  ((roleEdits[member.id] ?? member.role ?? "member").trim() ===
                                    (member.role ?? "member"))
                                }
                                data-testid={`button-save-role-${member.id}`}
                              >
                                <Check className="h-3.5 w-3.5 mr-1" /> Save
                              </Button>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() =>
                              removeMember.mutate({ teamId: selectedTeam.id, userId: member.user?.id ?? member.userId })
                            }
                            disabled={removeMember.isPending}
                            data-testid={`button-remove-member-${member.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p>Select a team to manage members</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
