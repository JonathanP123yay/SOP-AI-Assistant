import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useNotes } from "@/hooks/use-notes";
import { useTasks } from "@/hooks/use-tasks";
import { Brain, FileText, CheckCircle2, Clock, ArrowRight } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: notes, isLoading: loadingNotes } = useNotes();
  const { data: tasks, isLoading: loadingTasks } = useTasks();

  const recentNotes = notes?.slice(0, 3) || [];
  const pendingTasks = tasks?.filter(t => t.status !== 'done').slice(0, 4) || [];
  
  const stats = [
    { title: "Total Notes", value: notes?.filter(n => n.type === 'note').length || 0, icon: FileText, color: "text-blue-500" },
    { title: "Active SOPs", value: notes?.filter(n => n.type === 'sop').length || 0, icon: Brain, color: "text-purple-500" },
    { title: "Pending Tasks", value: tasks?.filter(t => t.status !== 'done').length || 0, icon: Clock, color: "text-amber-500" },
    { title: "Completed Tasks", value: tasks?.filter(t => t.status === 'done').length || 0, icon: CheckCircle2, color: "text-emerald-500" },
  ];

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Good morning</h1>
          <p className="text-muted-foreground mt-1">Here's an overview of your workspace today.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <Card key={i} className="hover:shadow-subtle transition-shadow duration-300">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">{stat.title}</p>
                  <h3 className="text-2xl font-bold font-display">{loadingNotes || loadingTasks ? '-' : stat.value}</h3>
                </div>
                <div className={`p-3 rounded-full bg-muted/50 ${stat.color}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-border/30 mb-4">
              <div className="space-y-1">
                <CardTitle className="text-lg">Recent Notes & SOPs</CardTitle>
                <CardDescription>Your latest captured thoughts</CardDescription>
              </div>
              <Link href="/notes" className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {loadingNotes ? (
                <div className="text-sm text-muted-foreground">Loading...</div>
              ) : recentNotes.length > 0 ? (
                recentNotes.map(note => (
                  <div key={note.id} className="group flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="mt-0.5 p-2 bg-primary/5 text-primary rounded-md">
                      {note.type === 'sop' ? <Brain className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none group-hover:text-primary transition-colors">{note.title}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">{note.content}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground text-center py-6">No recent notes found.</div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-border/30 mb-4">
              <div className="space-y-1">
                <CardTitle className="text-lg">Priority Tasks</CardTitle>
                <CardDescription>Tasks requiring your attention</CardDescription>
              </div>
              <Link href="/projects" className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
                Go to projects <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
               {loadingTasks ? (
                <div className="text-sm text-muted-foreground">Loading...</div>
              ) : pendingTasks.length > 0 ? (
                pendingTasks.map(task => (
                  <div key={task.id} className="flex items-center gap-3 p-3 rounded-lg border border-border/40 hover:border-border/80 transition-colors bg-card">
                    <div className={`h-2 w-2 rounded-full ${task.priority === 'high' ? 'bg-destructive' : task.priority === 'medium' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                    <div className="flex-1 flex justify-between items-center">
                      <p className="text-sm font-medium">{task.title}</p>
                      <span className="text-[10px] font-medium uppercase px-2 py-1 bg-muted rounded-full text-muted-foreground">
                        {task.status.replace('-', ' ')}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground text-center py-6">All caught up! No pending tasks.</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
