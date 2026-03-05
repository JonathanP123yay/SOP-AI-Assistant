import { Layout } from "@/components/layout";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useProjects, useCreateProject } from "@/hooks/use-projects";
import { Plus, Folder, ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

export default function Projects() {
  const { data: projects, isLoading } = useProjects();
  const createProject = useCreateProject();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    await createProject.mutateAsync({ name, description });
    setIsOpen(false);
    setName("");
    setDescription("");
  };

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight">Projects</h1>
            <p className="text-muted-foreground mt-1">Manage your workspaces and tasks.</p>
          </div>
          
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="hover-elevate shadow-md shadow-primary/10">
                <Plus className="mr-2 h-4 w-4" /> New Project
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create New Project</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Project Name</label>
                  <Input 
                    placeholder="E.g. Q4 Marketing Campaign" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="focus-visible:ring-primary/20"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Description (Optional)</label>
                  <Textarea 
                    placeholder="Briefly describe the goals..." 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="resize-none focus-visible:ring-primary/20"
                  />
                </div>
                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={createProject.isPending}>
                    {createProject.isPending ? "Creating..." : "Create Project"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1,2,3].map(i => <div key={i} className="h-40 rounded-xl bg-muted/50 animate-pulse" />)}
          </div>
        ) : projects?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed rounded-2xl bg-muted/10">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Folder className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-1">No projects yet</h3>
            <p className="text-muted-foreground mb-4 max-w-sm">Create your first project to start organizing tasks and related notes.</p>
            <Button variant="outline" onClick={() => setIsOpen(true)}>Create Project</Button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects?.map((project) => (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <Card className="group h-full cursor-pointer hover:shadow-lg hover:border-primary/30 transition-all duration-300">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="p-2.5 bg-primary/5 text-primary rounded-lg mb-3">
                        <Folder className="h-5 w-5" />
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-muted p-1.5 rounded-md">
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-primary transition-colors">{project.name}</CardTitle>
                    {project.description && (
                      <CardDescription className="line-clamp-2 mt-2">
                        {project.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
