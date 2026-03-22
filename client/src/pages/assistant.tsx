import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAssistant } from "@/hooks/use-ai";
import { Bot, Sparkles, Send, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

const suggestions = [
  "Summarize my current projects and blockers",
  "Draft an SOP for onboarding a new team member",
  "Create a polite email requesting a status update",
];

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export default function Assistant() {
  const assistant = useAssistant();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi, I'm Express AI. Tell me what you need and I'll help with SOPs, emails, and project planning.",
    },
  ]);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, assistant.isPending]);

  const trimmed = useMemo(() => input.trim(), [input]);

  const handleSend = async (content?: string) => {
    const message = (content ?? trimmed).trim();
    if (!message || assistant.isPending) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: message,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");

    try {
      const response = await assistant.mutateAsync({
        messages: nextMessages.map(({ role, content }) => ({ role, content })),
      });

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.reply || "",
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: "I ran into an error. Please try again.",
        },
      ]);
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content:
          "Hi, I'm Express AI. Tell me what you need and I'll help with SOPs, emails, and project planning.",
      },
    ]);
  };

  return (
    <Layout>
      <div className="flex flex-col gap-6 h-[calc(100vh-6rem)] animate-in fade-in duration-500">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-3xl font-display font-bold">AI Assistant</h1>
                <p className="text-sm text-muted-foreground">
                  Ask for SOPs, drafts, summaries, and structured plans.
                </p>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleClear}
            disabled={assistant.isPending || messages.length <= 1}
            data-testid="button-clear-chat"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Clear chat
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {suggestions.map((text) => (
            <Button
              key={text}
              variant="secondary"
              size="sm"
              className="rounded-full"
              onClick={() => handleSend(text)}
              disabled={assistant.isPending}
              data-testid="button-suggestion"
            >
              <Sparkles className="h-3.5 w-3.5 mr-2" />
              {text}
            </Button>
          ))}
        </div>

        <div className="flex-1 overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="flex h-full flex-col">
            <div className="flex-1 overflow-y-auto p-5 md:p-8 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/60 text-foreground"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <div className="prose prose-sm max-w-none text-foreground/90">
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    )}
                  </div>
                </div>
              ))}
              {assistant.isPending ? (
                <div className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm bg-muted/60 text-foreground">
                    <span className="animate-pulse">Thinking...</span>
                  </div>
                </div>
              ) : null}
              <div ref={endRef} />
            </div>

            <div className="border-t bg-background/80 p-4 md:p-6">
              <div className="flex flex-col gap-3">
                <Textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Ask for guidance, drafts, or summaries..."
                  className="min-h-[110px] resize-none"
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      handleSend();
                    }
                  }}
                  data-testid="input-assistant-message"
                />
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Press Enter to send, Shift+Enter for a new line.
                  </p>
                  <Button
                    onClick={() => handleSend()}
                    disabled={!trimmed || assistant.isPending}
                    data-testid="button-send-message"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Send
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
