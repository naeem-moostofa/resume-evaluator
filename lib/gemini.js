export async function generate(ai, contents, systemInstruction, responseJsonSchema, validate) {
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents,
    config: { systemInstruction, responseJsonSchema, responseMimeType: "application/json" }
  });
  const data = JSON.parse(response.text);
  if (!validate(data)) throw new Error("Invalid model output");
  return data;
}

export function endpoint(run) {
  return async (req, res) => {
    if (req.method !== "POST") return res.status(405).json({ error: "POST required" });
    try {
      // Keep the Node ESM entry point in Vercel function bundles.
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      return await run(ai, req.body || {}, res);
    } catch (err) {
      const limited = err.status === 429;
      return res.status(limited ? 429 : 502).json({
        error: limited ? "Rate limit reached. Try again later." : "Analysis failed. Please retry."
      });
    }
  };
}
