// POST /api/ai/chat
const chat = async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: "message is required." });

    if (!process.env.GEMINI_API_KEY)
      return res.status(503).json({ error: "AI service not configured (GEMINI_API_KEY missing)." });

    const { GoogleGenAI } = await import("@google/genai");
    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const contents = [];
    if (Array.isArray(history)) {
      for (const entry of history) {
        if (entry && (entry.role === "user" || entry.role === "model") &&
            Array.isArray(entry.parts) && entry.parts.length > 0) {
          contents.push({ role: entry.role, parts: entry.parts });
        }
      }
    }
    contents.push({ role: "user", parts: [{ text: message.trim() }] });

    const systemInstruction =
      "You are a helpful assistant for a Smart Waste Management platform called Kuralewo. " +
      "Help users with waste pickup requests, recycling tips, and payment questions. " +
      "Be concise and friendly.";

    const result = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: { systemInstruction, temperature: 0.2 },
    });

    const replyText =
      result?.text ??
      result?.candidates?.[0]?.content?.parts?.[0]?.text ??
      "No response generated.";

    res.json({ success: true, reply: replyText, response: replyText });
  } catch (err) {
    console.error("AI Chat error:", err.message);
    res.status(500).json({ error: "AI service unavailable. Please try again." });
  }
};

// DELETE /api/ai/chat/:sessionId  (stateless — just acknowledge)
const clearSession = (req, res) => res.json({ success: true });

module.exports = { chat, clearSession };
