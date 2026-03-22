export type LlamaChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const LLAMA_CPP_BASE_URL = process.env.LLAMA_CPP_BASE_URL || "http://127.0.0.1:8080/v1";
const LLAMA_CPP_MODEL = process.env.LLAMA_CPP_MODEL;
const LLAMA_CPP_API_KEY = process.env.LLAMA_CPP_API_KEY;
let cachedModel: string | null = null;

function buildUrl(path: string) {
  const base = LLAMA_CPP_BASE_URL.replace(/\/+$/, "");
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${base}${suffix}`;
}

export async function llamaChatCompletion(
  messages: LlamaChatMessage[],
  options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
  if (!LLAMA_CPP_MODEL && !cachedModel) {
    try {
      const res = await fetch(buildUrl("/models"), {
        headers: LLAMA_CPP_API_KEY ? { Authorization: `Bearer ${LLAMA_CPP_API_KEY}` } : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        cachedModel = data?.data?.[0]?.id ?? null;
      }
    } catch {
      cachedModel = null;
    }
  }

  const model = LLAMA_CPP_MODEL || cachedModel || "local-model";
  const res = await fetch(buildUrl("/chat/completions"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(LLAMA_CPP_API_KEY ? { Authorization: `Bearer ${LLAMA_CPP_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options?.temperature,
      max_tokens: options?.maxTokens,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`llama.cpp error ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}
