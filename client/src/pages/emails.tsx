import { Layout } from "@/components/layout";
import { useNotes, useCreateNote, useDeleteNote } from "@/hooks/use-notes";
import { useDraftEmail } from "@/hooks/use-ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Mail, Sparkles, Send, Copy } from "lucide-react";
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
    } catch (err) {
      // Handled
    }
  };

  const copyToClipboard = () => {
    if (!selectedEmail) return;
    navigator.clipboard.writeText(selectedEmail.content);
    toast({ title: "Copied to clipboard" });
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-6rem)] gap-6 animate-in fade-in duration-500">
        {/* Left Column */}
        <div className="w-1/3 flex flex-col min-w-[300px] border-r border-border/50 pr-6">
          <div className="flex items-center justify-between mb-6 shrink-0">
            <h1 className="text-2xl font-display font-bold">Email Drafts</h1>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button className="hover-elevate shadow-md shadow-primary/10">
                  <Sparkles className="mr-2 h-4 w-4" /> Draft Email
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader><DialogTitle className="flex items-center gap-2"><Mail className="h-5 w-5"/> AI Email Drafter</DialogTitle></DialogHeader>
                <form onSubmit={handleGenerate} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Subject / Intent</label>
                    <Input 
                      placeholder="e.g. Project Q3 Update" 
                      value={subject} onChange={e => setSubject(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Key Points to hit</label>
                    <Textarea 
                      placeholder="- Timeline is on track\n- Need budget approval for Phase 2" 
                      value={keyPoints} onChange={e => setKeyPoints(e.target.value)}
                      className="min-h-[120px] resize-none"
                      required
                    />
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={draftEmail.isPending} className="w-full">
                      {draftEmail.isPending ? "Drafting..." : "Generate Draft"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
             {isLoading ? (
               [1,2,3].map(i => <div key={i} className="h-20 bg-muted/50 rounded-lg animate-pulse" />)
            ) : emails?.map(email => (
                <div 
                  key={email.id}
                  onClick={() => setSelectedEmail(email)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 ${selectedEmail?.id === email.id ? 'bg-primary/5 border-primary/30 shadow-sm' : 'bg-card hover:border-primary/20'}`}
                >
                  <h3 className="font-semibold text-sm text-foreground mb-1 truncate">Subj: {email.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{email.content.replace(/[*#]/g, '')}</p>
                </div>
              ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="flex-1 overflow-y-auto bg-card rounded-2xl border shadow-sm flex flex-col relative">
          {selectedEmail ? (
            <div className="flex-1 flex flex-col h-full">
              {/* Fake Email Header Header */}
              <div className="border-b bg-muted/10 p-6 flex flex-col gap-2 shrink-0">
                <div className="flex justify-between items-start">
                   <h2 className="text-xl font-bold font-display">{selectedEmail.title}</h2>
                   <div className="flex gap-2">
                     <Button variant="outline" size="sm" onClick={copyToClipboard} className="h-8">
                       <Copy className="h-4 w-4 mr-2"/> Copy
                     </Button>
                     <Button variant="destructive" size="icon" className="h-8 w-8 hover:bg-destructive/90" onClick={() => { deleteNote.mutate(selectedEmail.id); setSelectedEmail(null); }}>
                       <Trash2 className="h-4 w-4" />
                     </Button>
                   </div>
                </div>
                <div className="text-sm text-muted-foreground flex items-center gap-2 mt-2 border border-border/50 bg-background px-3 py-1.5 rounded-md w-fit">
                  <span className="font-medium">Status:</span> Draft
                </div>
              </div>

              {/* Email Body */}
              <div className="p-8 flex-1 overflow-y-auto">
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
