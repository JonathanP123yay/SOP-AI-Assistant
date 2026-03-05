import { Layout } from "@/components/layout";
import { useNotes, useCreateNote, useDeleteNote } from "@/hooks/use-notes";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FileText, Plus, Trash2, Calendar } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";

export default function Notes() {
  const { data: notes, isLoading } = useNotes('note');
  const createNote = useCreateNote();
  const deleteNote = useDeleteNote();
  
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  
  const [selectedNote, setSelectedNote] = useState<any>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    
    await createNote.mutateAsync({ type: 'note', title, content });
    setIsOpen(false);
    setTitle("");
    setContent("");
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-6rem)] gap-6 animate-in fade-in duration-500">
        {/* Left Column: List */}
        <div className="w-1/3 flex flex-col min-w-[300px] border-r border-border/50 pr-6">
          <div className="flex items-center justify-between mb-6 shrink-0">
            <h1 className="text-2xl font-display font-bold">Notes</h1>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button size="icon" className="h-8 w-8 hover-elevate shadow-sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader><DialogTitle>Create Quick Note</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-4">
                  <Input 
                    placeholder="Note Title" 
                    value={title} onChange={e => setTitle(e.target.value)}
                    className="text-lg font-medium"
                    autoFocus
                  />
                  <Textarea 
                    placeholder="Start typing..." 
                    value={content} onChange={e => setContent(e.target.value)}
                    className="min-h-[200px] resize-none"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" disabled={createNote.isPending}>Save Note</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {isLoading ? (
               [1,2,3].map(i => <div key={i} className="h-24 bg-muted/50 rounded-lg animate-pulse" />)
            ) : notes?.length === 0 ? (
               <div className="text-center py-10 text-muted-foreground text-sm">No notes found. Create one to start.</div>
            ) : (
              notes?.map(note => (
                <div 
                  key={note.id}
                  onClick={() => setSelectedNote(note)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 ${selectedNote?.id === note.id ? 'bg-primary/5 border-primary/30 shadow-sm' : 'bg-card hover:border-primary/20 hover:shadow-subtle'}`}
                >
                  <h3 className="font-semibold text-foreground mb-1 truncate">{note.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{note.content}</p>
                  <div className="flex items-center text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                    <Calendar className="mr-1 h-3 w-3" />
                    {note.createdAt && format(new Date(note.createdAt), 'MMM d, yyyy')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Detail View */}
        <div className="flex-1 overflow-y-auto bg-card rounded-2xl border shadow-sm flex flex-col">
          {selectedNote ? (
            <div className="p-8 lg:p-10 flex-1 flex flex-col animate-in fade-in zoom-in-95 duration-300">
              <div className="flex justify-between items-start mb-8 border-b pb-6">
                <div>
                  <h2 className="text-3xl font-display font-bold text-foreground mb-2">{selectedNote.title}</h2>
                  <div className="text-sm text-muted-foreground flex items-center">
                     {selectedNote.createdAt && format(new Date(selectedNote.createdAt), 'MMMM d, yyyy • h:mm a')}
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive border-transparent hover:border-destructive/20"
                  onClick={() => {
                    deleteNote.mutate(selectedNote.id);
                    setSelectedNote(null);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="prose prose-sm md:prose-base flex-1 w-full max-w-none text-foreground/90">
                <ReactMarkdown>{selectedNote.content}</ReactMarkdown>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <div className="h-16 w-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <p>Select a note to read</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
