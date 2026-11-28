// Vercel serverless function: keeps the Gemini key on the server.
// Set GEMINI_API_KEY in Vercel -> Settings -> Environment Variables.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY is not set on the server." });

  const { systemPrompt, userText } = req.body || {};
  if (!userText || userText.length > 20000) return res.status(400).json({ error: "Missing or too-long input." });

  const r = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: String(systemPrompt || "").slice(0, 4000) }] },
        contents: [{ role: "user", parts: [{ text: userText }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
      }),
    }
  );
  const data = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: data?.error?.message || "Gemini error" });
  res.status(200).json({ text: data?.candidates?.[0]?.content?.parts?.[0]?.text || "" });
}
