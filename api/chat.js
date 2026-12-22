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
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents }),
      });
      const data = await r.json();
      if (r.ok) {
        const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("");
        if (reply) return res.status(200).json({ reply });
      }
    }
    const messages = [
      { role: "system", content: system },
      ...history.map((m) => ({ role: m.role === "model" ? "assistant" : "user", content: String(m.text || "").slice(0, 4000) })),
    ];
    const r = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "openai-fast", messages }),
    });
    const data = await r.json().catch(() => null);
    const reply = data?.choices?.[0]?.message?.content;
    if (!r.ok || !reply) return res.status(502).json({ error: "AI is busy. Try again in 1 minute." });
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(502).json({ error: "Network error. Try again." });
  }
}
