import { Layout } from "@/components/layout";
import { useNotes, useCreateNote, useDeleteNote } from "@/hooks/use-notes";
import { useGenerateSop, useCheckConflicts } from "@/hooks/use-ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Brain, Sparkles, ShieldAlert, Check, ArrowLeft, Trash2 } from "lucide-react";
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
    } catch {}
  };

  const handleCheckConflicts = async () => {
    if (!selectedSop) return;
    const res = await checkConflicts.mutateAsync({ content: selectedSop.content });
    setSelectedSop({ ...selectedSop, metadata: { ...selectedSop.metadata, conflicts: res.conflicts } });
  };

  const handleBack = () => setSelectedSop(null);

  return (
    <Layout>
      <div className="flex flex-col md:flex-row h-[calc(100vh-6rem)] gap-4 md:gap-6 animate-in fade-in duration-500">

        {/* List panel */}
        <div className={`${selectedSop ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-1/3 md:min-w-[280px] md:border-r md:border-border/50 md:pr-6`}>
          <div className="flex items-center justify-between mb-4 md:mb-6 shrink-0">
            <h1 className="text-2xl font-display font-bold">Standard Ops</h1>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button className="shadow-md shadow-primary/10 bg-indigo-600 hover:bg-indigo-700 text-white text-sm" data-testid="button-generate-sop">
                  <Sparkles className="mr-1.5 h-4 w-4" /> AI Generate
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[calc(100vw-2rem)] max-w-[500px] rounded-xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-indigo-500" /> Generate Policy / SOP
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleGenerate} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Topic / Objective</label>
                    <Input
                      placeholder="e.g. Employee Onboarding Process"
                      value={topic} onChange={e => setTopic(e.target.value)}
                      required
                      data-testid="input-sop-topic"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Context / Specific Rules (Optional)</label>
                    <Textarea
                      placeholder="Any specific company rules to include..."
                      value={context} onChange={e => setContext(e.target.value)}
                      className="min-h-[100px] resize-none"
                      data-testid="input-sop-context"
                    />
                  </div>
                  <Button type="submit" disabled={generateSop.isPending} className="bg-indigo-600 hover:bg-indigo-700 text-white w-full" data-testid="button-submit-sop">
                    {generateSop.isPending ? "Generating via AI..." : "Generate SOP"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {isLoading ? (
              [1, 2, 3].map(i => <div key={i} className="h-20 bg-muted/50 rounded-lg animate-pulse" />)
            ) : sops?.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground text-sm">
                <Brain className="h-10 w-10 mx-auto mb-3 opacity-30" />
                No SOPs yet. Generate one with AI.
              </div>
            ) : sops?.map(sop => (
              <div
                key={sop.id}
                onClick={() => setSelectedSop(sop)}
                className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 active:scale-[0.98] ${selectedSop?.id === sop.id ? 'bg-indigo-50/50 border-indigo-200 shadow-sm dark:bg-indigo-950/20 dark:border-indigo-800' : 'bg-card hover:border-primary/20 hover:shadow-sm'}`}
                data-testid={`card-sop-${sop.id}`}
              >
                <h3 className="font-semibold text-foreground mb-2 truncate">{sop.title}</h3>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{sop.createdAt && format(new Date(sop.createdAt), 'MMM d, yyyy')}</span>
                  {sop.metadata?.conflicts?.length > 0 ? (
                    <span className="flex items-center text-amber-600 font-medium bg-amber-50 px-2 py-0.5 rounded-full text-[11px] dark:bg-amber-950/40">
                      <ShieldAlert className="w-3 h-3 mr-1" /> Conflicts
                    </span>
                  ) : (
                    <span className="flex items-center text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full text-[11px] dark:bg-emerald-950/40">
                      <Check className="w-3 h-3 mr-1" /> Clean
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className={`${selectedSop ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden bg-card rounded-2xl border shadow-sm`}>
          {selectedSop ? (
            <div className="flex-1 flex flex-col overflow-y-auto animate-in fade-in zoom-in-95 duration-300">
              {/* Mobile back bar */}
              <div className="flex items-center gap-3 p-4 border-b md:hidden shrink-0">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleBack} data-testid="button-back-sops">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <span className="font-semibold truncate flex-1">{selectedSop.title}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:bg-destructive/10"
                  onClick={() => { deleteNote.mutate(selectedSop.id); setSelectedSop(null); }}
                  data-testid="button-delete-sop-mobile"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="p-5 md:p-8 lg:p-10">
                {/* Desktop title + delete */}
                <div className="hidden md:flex justify-between items-start mb-6">
                  <h2 className="text-3xl font-display font-bold text-foreground">{selectedSop.title}</h2>
                  <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10"
                    onClick={() => { deleteNote.mutate(selectedSop.id); setSelectedSop(null); }}
                    data-testid="button-delete-sop"
                  >
                    Delete
                  </Button>
                </div>

                {/* Compliance check */}
                <div className="mb-6 bg-muted/30 border rounded-xl p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex-1">
                    <h4 className="font-semibold text-sm flex items-center gap-2 mb-1">
                      <ShieldAlert className="h-4 w-4 text-primary" /> Compliance Check
                    </h4>
                    {selectedSop.metadata?.conflicts?.length > 0 ? (
                      <ul className="text-sm text-amber-700 list-disc ml-5 mt-2 dark:text-amber-400">
                        {selectedSop.metadata.conflicts.map((c: string, i: number) => <li key={i}>{c}</li>)}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">No conflicts detected with existing policies.</p>
                    )}
                  </div>
                  <Button size="sm" variant="outline" onClick={handleCheckConflicts} disabled={checkConflicts.isPending} className="shrink-0 w-full sm:w-auto" data-testid="button-recheck-conflicts">
                    {checkConflicts.isPending ? "Checking..." : "Re-check"}
                  </Button>
                </div>

                <div className="prose prose-sm md:prose-base max-w-none text-foreground/90">
                  <ReactMarkdown>{selectedSop.content}</ReactMarkdown>
                </div>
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
