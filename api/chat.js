export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "API key not set yet. Owner: add GEMINI_API_KEY in Vercel Settings." });
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12) : [];
  if (!history.length) return res.status(400).json({ error: "No message" });
  const contents = history.map((m) => ({
    role: m.role === "model" ? "model" : "user",
    parts: [{ text: String(m.text || "").slice(0, 4000) }],
  }));
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: "You are RAHUL AI CHATBOT, a friendly helpful assistant made by Rahul. Reply in the same language as the user (English, Urdu, Roman Urdu or Hindi). Keep answers clear and helpful." }],
          },
          contents,
        }),
      }
    );
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || "AI service error" });
    const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "Sorry, no reply.";
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(502).json({ error: "Network error. Try again." });
  }
}
