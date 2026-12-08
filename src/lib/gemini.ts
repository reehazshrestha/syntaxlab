/** Server-side Gemini transport. Keys are per-request and are never persisted or logged. */
const BASE = "https://generativelanguage.googleapis.com/v1beta";
export class GeminiError extends Error {
  status: number;
  upstreamStatus?: number;
  noModelQuota: boolean;
  constructor(message: string, status = 502, upstreamStatus?: number, noModelQuota = false) { super(message); this.status = status; this.upstreamStatus = upstreamStatus; this.noModelQuota = noModelQuota; }
}
export const GEMINI_BUDGET_MS = 20_000;
const ATTEMPT_MS = 8_000;
const DISCOVERY_MS = 3_000;
type RequestOptions = { deadline?: number; timeoutMs?: number };
function attemptTimeout(options: RequestOptions = {}) {
  const remaining = options.deadline === undefined ? Infinity : options.deadline - Date.now();
  if (remaining <= 0) throw new GeminiError("Gemini did not reply within the time limit. Please try again shortly.",504,504);
  return Math.max(1,Math.min(options.timeoutMs ?? ATTEMPT_MS,remaining));
}
function canTryAlternative(error: unknown) {
  return error instanceof GeminiError && (error.noModelQuota || [404,408,500,502,503,504].includes(error.upstreamStatus ?? 0));
}
function tutorModel(name: string) {
  return /^gemini-[\w.-]+$/.test(name) && !/image|audio|tts|robotics|embedding|computer-use|omni|transcribe|banana|customtools/i.test(name);
}
// Google redirects these retired aliases to newer models. Use their real names
// so the request gets the matching thinking controls and the browser remembers it.
function currentModel(name: string) {
  if (name === "gemini-2.5-flash") return "gemini-3.5-flash-lite";
  if (name === "gemini-2.5-pro") return "gemini-3.8-flash";
  return name;
}
function thinkingConfig(model: string) {
  if (/^gemini-2\.5-flash-lite(?:-|$)/.test(model)) return { thinkingBudget: 0 };
  if (/^gemini-3(?:\.\d+)?-/.test(model)) {
    // All general text Gemini 3 models support LOW. Only verified Flash variants
    // receive MINIMAL: 3.7/3.8 reject it, and future models may differ too.
    const minimal = /^gemini-(?:3\.(?:1|5)-flash-lite|3\.(?:5|6)-flash|3-flash-preview)(?:-|$)/.test(model);
    return { thinkingLevel: minimal ? "MINIMAL" : "LOW" };
  }
  if (/^gemini-4-/.test(model)) return { thinkingLevel: "LOW" };
  return undefined;
}
type Model = { name: string; supportedGenerationMethods?: string[] };
async function google(path: string, key: string, init: RequestInit = {}, options: RequestOptions = {}) {
  const timeoutMs = attemptTimeout(options);
  let response: Response;
  let body;
  try {
    response = await fetch(`${BASE}/${path}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(timeoutMs), headers: { "Content-Type": "application/json", "x-goog-api-key": key, ...init.headers } });
    // Reading the body is part of the same timed attempt as receiving headers.
    body = await response.json();
  } catch(e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    if (timedOut) throw new GeminiError("Gemini is taking longer than usual. Please try again shortly, or use Test & save in settings to choose a faster model.",504,504);
    if (e instanceof SyntaxError) throw new GeminiError("Google returned an unreadable response. Please try again.",502,502);
    throw new GeminiError("The app could not reach Google Gemini. Please try again shortly.");
  }
  if (!response.ok) {
    const noModelQuota = response.status === 429 && (
      /\blimit:\s*0\b/i.test(body.error?.message ?? "") ||
      (body.error?.details ?? []).some((detail: { violations?: { quotaValue?: string }[] }) => detail.violations?.some(v => v.quotaValue === "0"))
    );
    const messages: Record<number,string> = {
      400: "Google rejected the request. Check that this is a Gemini API key from Google AI Studio.",
      401: "The Gemini key is not valid. Create or copy your key again in Google AI Studio.",
      403: "Google denied access. Check the key's API permissions, restrictions, and whether Gemini is available for your account and region. A website-only restricted key cannot be used by this server connection.",
      404: "That Gemini model is no longer available. Open settings and test the connection again to choose an available model.",
      429: noModelQuota
        ? "This Gemini model has no quota allocated to your project. Open settings and test another Flash model; waiting alone may not help."
        : "This Gemini model has reached your project's quota or rate limit. Check usage in Google AI Studio and try again later.",
      503: "Gemini is busy. Please try again shortly.",
    };
    throw new GeminiError(messages[response.status] ?? `Google Gemini returned HTTP ${response.status}. Please try again.`, response.status === 429 ? 429 : 502, response.status, noModelQuota);
  }
  return body;
}
export async function availableModels(key: string, options: RequestOptions = {}): Promise<string[]> {
  const discoveryDeadline = Math.min(options.deadline ?? Infinity, Date.now() + DISCOVERY_MS);
  let token = ""; const models: Model[] = [];
  for (let page=0; page<10; page++) {
    const data = await google(`models?pageSize=100${token ? `&pageToken=${encodeURIComponent(token)}` : ""}`,key,{}, { ...options, deadline: discoveryDeadline, timeoutMs: DISCOVERY_MS });
    models.push(...(Array.isArray(data.models) ? data.models : []));
    token = typeof data.nextPageToken === "string" ? data.nextPageToken : "";
    if (!token) break;
  }
  const names = [...new Set(models.filter(m => m.supportedGenerationMethods?.includes("generateContent") && m.name.startsWith("models/") && tutorModel(m.name.slice(7))).map(m => currentModel(m.name.slice(7))))];
  const score = (name: string) =>
    (/^gemini-\d+(?:\.\d+)?-flash/.test(name) ? 30 : /flash/.test(name) ? 10 : 0) +
    (!/preview|experimental|exp-/.test(name) ? 100 : 0) + (/flash-lite/.test(name) ? 20 : 0);
  names.sort((a,b) => score(b)-score(a) || b.localeCompare(a,undefined,{ numeric: true }));
  if (!names.length) throw new GeminiError("This key has no Gemini text models available. Check access in Google AI Studio.");
  return names;
}
export async function generateGemini(key: string, model: string, instruction: string, context: string, options: RequestOptions = {}): Promise<string> {
  model = currentModel(model);
  if (!/^gemini-[\w.-]+$/.test(model)) throw new GeminiError("Choose a Gemini model in settings.",400);
  const data = await google(`models/${encodeURIComponent(model)}:generateContent`,key,{
    method: "POST", body: JSON.stringify({ systemInstruction: { parts: [{ text: instruction }] }, contents: [{ role: "user", parts: [{ text: context }] }], generationConfig: { maxOutputTokens: 2048, ...(thinkingConfig(model) ? { thinkingConfig: thinkingConfig(model) } : {}) } }),
  }, options);
  const candidate = data.candidates?.[0];
  if (data.promptFeedback?.blockReason || /SAFETY|RECITATION|BLOCKLIST|PROHIBITED_CONTENT/.test(candidate?.finishReason ?? "")) throw new GeminiError("Gemini could not answer this request. Try asking about a smaller part of your code.");
  const text = (candidate?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("").trim();
  if (!text) throw new GeminiError("Gemini returned no answer. Try another available model in settings.");
  return text;
}

/** Prefer low-latency text models; use at most two generation attempts. */
export async function connectGemini(key: string, preferred?: string, options: RequestOptions = {}) {
  const deadline = Math.min(options.deadline ?? Infinity, Date.now() + GEMINI_BUDGET_MS);
  preferred = preferred ? currentModel(preferred) : undefined;
  const models = await availableModels(key,{deadline});
  // Automatic selection prefers Lite; an explicit supported choice is still respected.
  const first = preferred && models.includes(preferred) ? preferred : models[0];
  const candidates = [...new Set([first,...models])].slice(0,2);
  for (const model of candidates) {
    try {
      await generateGemini(key,model,"Reply with only the word Connected.","Test the connection.",{deadline});
      return { model, models, message: "Connected to Gemini." };
    } catch(e) {
      if (!canTryAlternative(e) || model === candidates.at(-1)) throw e;
    }
  }
  throw new GeminiError("No available model could complete the connection test.");
}

/** Recover actual hints too, without repeating model discovery on every successful request. */
export async function generateGeminiWithFallback(key: string, preferred: string, instruction: string, context: string, options: RequestOptions = {}) {
  const deadline = Math.min(options.deadline ?? Infinity, Date.now() + GEMINI_BUDGET_MS);
  preferred = currentModel(preferred);
  if (tutorModel(preferred)) {
    try { return { text: await generateGemini(key,preferred,instruction,context,{deadline}), model: preferred }; }
    catch(e) { if (!canTryAlternative(e)) throw e; }
  }
  const models = await availableModels(key,{deadline});
  const alternative = models.find(m => m !== preferred);
  if (!alternative) throw new GeminiError("No alternative Gemini model is available. Please try again later.",503);
  return { text: await generateGemini(key,alternative,instruction,context,{deadline}), model: alternative };
}
