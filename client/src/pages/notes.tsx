import { Layout } from "@/components/layout";
import { useNotes, useCreateNote, useDeleteNote } from "@/hooks/use-notes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FileText, Plus, Trash2, Calendar, ArrowLeft } from "lucide-react";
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

  const handleSelect = (note: any) => setSelectedNote(note);
  const handleBack = () => setSelectedNote(null);

  return (
    <Layout>
      <div className="flex flex-col md:flex-row h-[calc(100vh-6rem)] gap-4 md:gap-6 animate-in fade-in duration-500">

        {/* List panel — hidden on mobile when detail is open */}
        <div className={`${selectedNote ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-1/3 md:min-w-[280px] md:border-r md:border-border/50 md:pr-6`}>
          <div className="flex items-center justify-between mb-4 md:mb-6 shrink-0">
            <h1 className="text-2xl font-display font-bold">Notes</h1>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button size="icon" className="h-8 w-8 shadow-sm" data-testid="button-new-note">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[calc(100vw-2rem)] max-w-[600px] rounded-xl">
                <DialogHeader><DialogTitle>Create Quick Note</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-4">
                  <Input
                    placeholder="Note Title"
                    value={title} onChange={e => setTitle(e.target.value)}
                    className="text-base font-medium"
                    autoFocus
                    data-testid="input-note-title"
                  />
                  <Textarea
                    placeholder="Start typing..."
                    value={content} onChange={e => setContent(e.target.value)}
                    className="min-h-[180px] resize-none"
                    data-testid="input-note-content"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" disabled={createNote.isPending} className="w-full sm:w-auto" data-testid="button-save-note">
                      Save Note
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {isLoading ? (
              [1, 2, 3].map(i => <div key={i} className="h-24 bg-muted/50 rounded-lg animate-pulse" />)
            ) : notes?.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground text-sm">
                <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
                No notes yet. Tap + to create one.
              </div>
            ) : (
              notes?.map(note => (
                <div
                  key={note.id}
                  onClick={() => handleSelect(note)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 active:scale-[0.98] ${selectedNote?.id === note.id ? 'bg-primary/5 border-primary/30 shadow-sm' : 'bg-card hover:border-primary/20 hover:shadow-sm'}`}
                  data-testid={`card-note-${note.id}`}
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

        {/* Detail panel — hidden on mobile when nothing selected */}
        <div className={`${selectedNote ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden bg-card rounded-2xl border shadow-sm`}>
          {selectedNote ? (
            <div className="flex-1 flex flex-col overflow-y-auto animate-in fade-in zoom-in-95 duration-300">
              {/* Mobile back bar */}
              <div className="flex items-center gap-3 p-4 border-b md:hidden shrink-0">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleBack} data-testid="button-back-notes">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <span className="font-semibold truncate flex-1">{selectedNote.title}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:bg-destructive/10"
                  onClick={() => { deleteNote.mutate(selectedNote.id); setSelectedNote(null); }}
                  data-testid="button-delete-note-mobile"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Desktop header */}
              <div className="hidden md:flex justify-between items-start p-8 lg:p-10 pb-6 border-b shrink-0">
                <div>
                  <h2 className="text-3xl font-display font-bold text-foreground mb-2">{selectedNote.title}</h2>
                  <div className="text-sm text-muted-foreground">
                    {selectedNote.createdAt && format(new Date(selectedNote.createdAt), 'MMMM d, yyyy • h:mm a')}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive border-transparent hover:border-destructive/20"
                  onClick={() => { deleteNote.mutate(selectedNote.id); setSelectedNote(null); }}
                  data-testid="button-delete-note"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="p-5 md:p-8 lg:p-10 prose prose-sm md:prose-base max-w-none text-foreground/90">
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
