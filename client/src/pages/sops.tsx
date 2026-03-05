import { Layout } from "@/components/layout";
import { useNotes, useCreateNote, useDeleteNote } from "@/hooks/use-notes";
import { useGenerateSop, useCheckConflicts } from "@/hooks/use-ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Brain, Sparkles, ShieldAlert, Check } from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { format } from "date-fns";

export default function SOPs() {
  const { data: sops, isLoading } = useNotes('sop');
  const createNote = useCreateNote();
  const deleteNote = useDeleteNote();
  const generateSop = useGenerateSop();
  const checkConflicts = useCheckConflicts();
  
  const [isOpen, setIsOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [selectedSop, setSelectedSop] = useState<any>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    
    try {
      const aiResponse = await generateSop.mutateAsync({ topic, context });
      const newSop = await createNote.mutateAsync({ 
        type: 'sop', 
        title: topic, 
        content: aiResponse.content,
        metadata: { conflicts: aiResponse.conflicts || [] }
      });
      setIsOpen(false);
      setTopic("");
      setContext("");
      setSelectedSop(newSop);
    } catch (err) {
      // Handled by mutation toast
    }
  };

  const handleCheckConflicts = async () => {
    if (!selectedSop) return;
    const res = await checkConflicts.mutateAsync({ content: selectedSop.content });
    // In a real app, we'd update the SOP metadata with new conflicts here using useUpdateNote
    setSelectedSop({
      ...selectedSop,
      metadata: { ...selectedSop.metadata, conflicts: res.conflicts }
    });
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-6rem)] gap-6 animate-in fade-in duration-500">
        {/* Left Column */}
        <div className="w-1/3 flex flex-col min-w-[300px] border-r border-border/50 pr-6">
          <div className="flex items-center justify-between mb-6 shrink-0">
            <h1 className="text-2xl font-display font-bold">Standard Ops</h1>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button className="hover-elevate shadow-md shadow-primary/10 bg-indigo-600 hover:bg-indigo-700 text-white">
                  <Sparkles className="mr-2 h-4 w-4" /> AI Generate
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader><DialogTitle className="flex items-center gap-2"><Brain className="h-5 w-5 text-indigo-500"/> Generate Policy / SOP</DialogTitle></DialogHeader>
                <form onSubmit={handleGenerate} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Topic / Objective</label>
                    <Input 
                      placeholder="e.g. Employee Onboarding Process" 
                      value={topic} onChange={e => setTopic(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Context / Specific Rules (Optional)</label>
                    <Textarea 
                      placeholder="Any specific company rules to include..." 
                      value={context} onChange={e => setContext(e.target.value)}
                      className="min-h-[100px] resize-none"
                    />
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={generateSop.isPending} className="bg-indigo-600 hover:bg-indigo-700 text-white w-full">
                      {generateSop.isPending ? "Generating via AI..." : "Generate SOP"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
             {isLoading ? (
               [1,2,3].map(i => <div key={i} className="h-20 bg-muted/50 rounded-lg animate-pulse" />)
            ) : sops?.map(sop => (
                <div 
                  key={sop.id}
                  onClick={() => setSelectedSop(sop)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 ${selectedSop?.id === sop.id ? 'bg-indigo-50/50 border-indigo-200 shadow-sm' : 'bg-card hover:border-primary/20'}`}
                >
                  <h3 className="font-semibold text-foreground mb-2 truncate">{sop.title}</h3>
                  <div className="flex items-center justify-between text-xs">
                     <span className="text-muted-foreground">{sop.createdAt && format(new Date(sop.createdAt), 'MMM d, yyyy')}</span>
                     {sop.metadata?.conflicts?.length > 0 ? (
                       <span className="flex items-center text-amber-600 font-medium bg-amber-50 px-2 py-0.5 rounded-full"><ShieldAlert className="w-3 h-3 mr-1"/> Conflicts</span>
                     ) : (
                       <span className="flex items-center text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full"><Check className="w-3 h-3 mr-1"/> Clean</span>
                     )}
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="flex-1 overflow-y-auto bg-card rounded-2xl border shadow-sm flex flex-col relative">
          {selectedSop ? (
            <div className="p-8 lg:p-10 flex-1 flex flex-col">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-3xl font-display font-bold text-foreground">{selectedSop.title}</h2>
                <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10" onClick={() => { deleteNote.mutate(selectedSop.id); setSelectedSop(null); }}>Delete</Button>
              </div>

              {/* Conflict Analysis Banner */}
              <div className="mb-8 bg-muted/30 border rounded-xl p-4 flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-sm flex items-center gap-2 mb-1">
                    <ShieldAlert className="h-4 w-4 text-primary" /> Compliance Check
                  </h4>
                  {selectedSop.metadata?.conflicts?.length > 0 ? (
                    <ul className="text-sm text-amber-700 list-disc ml-5 mt-2">
                      {selectedSop.metadata.conflicts.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No conflicts detected with existing policies.</p>
                  )}
                </div>
                <Button size="sm" variant="outline" onClick={handleCheckConflicts} disabled={checkConflicts.isPending}>
                  {checkConflicts.isPending ? "Checking..." : "Re-check"}
                </Button>
              </div>

              <div className="prose prose-sm md:prose-base flex-1 w-full max-w-none text-foreground/90">
                <ReactMarkdown>{selectedSop.content}</ReactMarkdown>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <Brain className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p>Select a Standard Operating Procedure</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
