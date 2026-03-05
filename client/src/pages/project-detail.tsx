import { Layout } from "@/components/layout";
import { useProject } from "@/hooks/use-projects";
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from "@/hooks/use-tasks";
import { useRoute } from "wouter";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Plus, Trash2, Calendar, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState } from "react";
import { format } from "date-fns";

const COLUMNS = [
  { id: "todo", title: "To Do" },
  { id: "in-progress", title: "In Progress" },
  { id: "done", title: "Completed" }
];

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const projectId = parseInt(params?.id || "0");
  
  const { data: project } = useProject(projectId);
  const { data: tasks = [] } = useTasks(projectId);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const createTask = useCreateTask();

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const onDragEnd = (result: any) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;

    const taskId = parseInt(draggableId);
    updateTask.mutate({ id: taskId, status: destination.droppableId });
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await createTask.mutateAsync({
      projectId,
      title: newTaskTitle,
      status: "todo",
      priority: "medium"
    });
    setNewTaskTitle("");
    setIsAddOpen(false);
  };

  if (!project) return null;

  return (
    <Layout>
      <div className="space-y-8 flex flex-col h-[calc(100vh-8rem)] animate-in fade-in duration-500">
        <div className="flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight">{project.name}</h1>
            {project.description && <p className="text-muted-foreground mt-1">{project.description}</p>}
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="hover-elevate shadow-md shadow-primary/10">
                <Plus className="mr-2 h-4 w-4" /> Add Task
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Task</DialogTitle></DialogHeader>
              <form onSubmit={handleCreateTask} className="space-y-4 pt-4">
                <Input 
                  placeholder="What needs to be done?" 
                  value={newTaskTitle}
                  onChange={e => setNewTaskTitle(e.target.value)}
                  autoFocus
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={createTask.isPending}>Add</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-6 overflow-x-auto pb-4 flex-1 min-h-0">
            {COLUMNS.map(column => {
              const columnTasks = tasks.filter(t => t.status === column.id);
              
              return (
                <div key={column.id} className="flex flex-col w-80 shrink-0 bg-muted/30 rounded-xl border border-border/50 overflow-hidden">
                  <div className="p-4 border-b border-border/50 bg-muted/10 flex justify-between items-center shrink-0">
                    <h3 className="font-semibold text-sm">{column.title}</h3>
                    <span className="text-xs font-medium bg-background px-2 py-0.5 rounded-full border">
                      {columnTasks.length}
                    </span>
                  </div>
                  
                  <Droppable droppableId={column.id}>
                    {(provided, snapshot) => (
                      <div 
                        ref={provided.innerRef} 
                        {...provided.droppableProps}
                        className={`flex-1 p-3 space-y-3 overflow-y-auto transition-colors ${snapshot.isDraggingOver ? 'bg-primary/5' : ''}`}
                      >
                        {columnTasks.map((task, index) => (
                          <Draggable key={task.id} draggableId={task.id.toString()} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className={`bg-card p-4 rounded-lg border shadow-sm group ${snapshot.isDragging ? 'shadow-lg ring-1 ring-primary/20 scale-[1.02]' : 'hover:border-primary/30'} transition-all`}
                              >
                                <div className="flex gap-2 items-start">
                                  <div {...provided.dragHandleProps} className="mt-1 text-muted-foreground/50 hover:text-foreground cursor-grab active:cursor-grabbing">
                                    <GripVertical className="h-4 w-4" />
                                  </div>
                                  <div className="flex-1 space-y-2">
                                    <p className="text-sm font-medium leading-snug">{task.title}</p>
                                    
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        {task.dueDate && (
                                          <div className="flex items-center text-[10px] text-muted-foreground font-medium">
                                            <Calendar className="mr-1 h-3 w-3" />
                                            {format(new Date(task.dueDate), 'MMM d')}
                                          </div>
                                        )}
                                      </div>
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10"
                                        onClick={() => deleteTask.mutate(task.id)}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              );
            })}
          </div>
        </DragDropContext>
      </div>
    </Layout>
  );
}
