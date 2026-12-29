import { endpoint, generate } from "../../lib/gemini.js";
import { sectionSchema, validSections } from "../../src/analysisSchema.js";

export default endpoint(async (ai, { prompt }, res) => {
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "Job description required" });
  }
  const instruction = "Extract skills, required past experience and education from the job description as plain text. Use an empty string for absent requirements. Return only JSON.";
  const sections = await generate(ai, prompt, instruction, sectionSchema, validSections);
  return res.status(200).json(sections);
});
