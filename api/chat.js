export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
  if (!history.length) return res.status(400).json({ error: "No message" });

  // If owner later adds GEMINI_API_KEY in Vercel, use Gemini. Otherwise free no-key AI.
  const key = process.env.GEMINI_API_KEY;
  const system = "You are RAHUL AI CHATBOT, a friendly helpful assistant made by Rahul. Reply in the same language as the user (English, Urdu, Roman Urdu or Hindi). Keep answers clear and helpful.";
  try {
    if (key) {
      const contents = history.map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.text || "").slice(0, 4000) }],
      }));
      let lastError = "";
      for (const model of ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-flash-latest"]) {
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents }),
        });
        const data = await r.json().catch(() => null);
        if (r.ok) {
          const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("");
          if (reply) return res.status(200).json({ reply });
        } else {
          lastError = data?.error?.message || String(r.status);
        }
      }
      return res.status(502).json({ error: "Gemini: " + lastError });
    }
    const prompt = history.map((m) => (m.role === "model" ? "Assistant: " : "User: ") + String(m.text || "").slice(0, 1500)).join("\n") + "\nAssistant:";
    const url = "https://text.pollinations.ai/" + encodeURIComponent(prompt) + "?model=openai-fast&system=" + encodeURIComponent(system);
    const r = await fetch(url, { signal: AbortSignal.timeout(50000) });
    const reply = (await r.text()).trim();
    if (!r.ok || !reply || reply.startsWith("Free limit reached")) return res.status(502).json({ error: "AI is busy. Wait 45 seconds and try again." });
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(502).json({ error: "Network error. Try again." });
  }
}
