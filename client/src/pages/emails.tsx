import { Layout } from "@/components/layout";
import { useNotes, useCreateNote, useDeleteNote } from "@/hooks/use-notes";
import { useDraftEmail } from "@/hooks/use-ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Mail, Sparkles, Copy, ArrowLeft, Trash2 } from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { useToast } from "@/hooks/use-toast";

export default function Emails() {
  const { data: emails, isLoading } = useNotes('email');
  const createNote = useCreateNote();
  const deleteNote = useDeleteNote();
  const draftEmail = useDraftEmail();
  const { toast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [keyPoints, setKeyPoints] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<any>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !keyPoints.trim()) return;
    try {
      const aiResponse = await draftEmail.mutateAsync({ subject, keyPoints });
      const newEmail = await createNote.mutateAsync({
        type: 'email',
        title: subject,
        content: aiResponse.content
      });
      setIsOpen(false);
      setSubject("");
      setKeyPoints("");
      setSelectedEmail(newEmail);
    } catch {}
  };

  const copyToClipboard = () => {
    if (!selectedEmail) return;
    navigator.clipboard.writeText(selectedEmail.content);
    toast({ title: "Copied to clipboard" });
  };

  const handleBack = () => setSelectedEmail(null);

  return (
    <Layout>
      <div className="flex flex-col md:flex-row h-[calc(100vh-6rem)] gap-4 md:gap-6 animate-in fade-in duration-500">

        {/* List panel */}
        <div className={`${selectedEmail ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-1/3 md:min-w-[280px] md:border-r md:border-border/50 md:pr-6`}>
          <div className="flex items-center justify-between mb-4 md:mb-6 shrink-0">
            <h1 className="text-2xl font-display font-bold">Email Drafts</h1>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button className="shadow-md shadow-primary/10 text-sm" data-testid="button-draft-email">
                  <Sparkles className="mr-1.5 h-4 w-4" /> Draft Email
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[calc(100vw-2rem)] max-w-[500px] rounded-xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" /> AI Email Drafter
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleGenerate} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Subject / Intent</label>
                    <Input
                      placeholder="e.g. Project Q3 Update"
                      value={subject} onChange={e => setSubject(e.target.value)}
                      required
                      data-testid="input-email-subject"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Key Points to hit</label>
                    <Textarea
                      placeholder={"- Timeline is on track\n- Need budget approval for Phase 2"}
                      value={keyPoints} onChange={e => setKeyPoints(e.target.value)}
                      className="min-h-[120px] resize-none"
                      required
                      data-testid="input-email-keypoints"
                    />
                  </div>
                  <Button type="submit" disabled={draftEmail.isPending} className="w-full" data-testid="button-submit-email">
                    {draftEmail.isPending ? "Drafting..." : "Generate Draft"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {isLoading ? (
              [1, 2, 3].map(i => <div key={i} className="h-20 bg-muted/50 rounded-lg animate-pulse" />)
            ) : emails?.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground text-sm">
                <Mail className="h-10 w-10 mx-auto mb-3 opacity-30" />
                No drafts yet. Generate one with AI.
              </div>
            ) : emails?.map(email => (
              <div
                key={email.id}
                onClick={() => setSelectedEmail(email)}
                className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 active:scale-[0.98] ${selectedEmail?.id === email.id ? 'bg-primary/5 border-primary/30 shadow-sm' : 'bg-card hover:border-primary/20 hover:shadow-sm'}`}
                data-testid={`card-email-${email.id}`}
              >
                <h3 className="font-semibold text-sm text-foreground mb-1 truncate">Subj: {email.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2">{email.content.replace(/[*#]/g, '')}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className={`${selectedEmail ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden bg-card rounded-2xl border shadow-sm`}>
          {selectedEmail ? (
            <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-300">
              {/* Mobile back bar */}
              <div className="flex items-center gap-3 p-4 border-b md:hidden shrink-0">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleBack} data-testid="button-back-emails">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <span className="font-semibold truncate flex-1">{selectedEmail.title}</span>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={copyToClipboard} data-testid="button-copy-email-mobile">
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:bg-destructive/10"
                  onClick={() => { deleteNote.mutate(selectedEmail.id); setSelectedEmail(null); }}
                  data-testid="button-delete-email-mobile"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Desktop header */}
              <div className="hidden md:block border-b bg-muted/10 p-6 shrink-0">
                <div className="flex justify-between items-start">
                  <h2 className="text-xl font-bold font-display">{selectedEmail.title}</h2>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={copyToClipboard} className="h-8" data-testid="button-copy-email">
                      <Copy className="h-4 w-4 mr-2" /> Copy
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => { deleteNote.mutate(selectedEmail.id); setSelectedEmail(null); }}
                      data-testid="button-delete-email"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground flex items-center gap-2 mt-3 border border-border/50 bg-background px-3 py-1.5 rounded-md w-fit">
                  <span className="font-medium">Status:</span> Draft
                </div>
              </div>

              {/* Body */}
              <div className="p-5 md:p-8 flex-1 overflow-y-auto">
                <div className="prose prose-sm md:prose-base max-w-none text-foreground/90 font-sans">
                  <ReactMarkdown>{selectedEmail.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <Mail className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p>Select an email draft</p>
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
}
