import { endpoint, generate } from "../../lib/gemini.js";
import { SYSTEM_INSTRUCTION_SCORE, SYSTEM_INSTRUCTION_SKILLS } from "../../lib/instructions.js";
import { scoreSchema, sectionSchema, validScore, validSections } from "../../src/analysisSchema.js";

export default endpoint(async (ai, { base64pdf }, res) => {
  if (!base64pdf) return res.status(400).json({ error: "PDF required" });
  const contents = [
    { inlineData: { mimeType: "application/pdf", data: base64pdf } },
    { text: "Analyze this resume according to the instructions and return JSON." }
  ];
  const score = await generate(ai, contents, SYSTEM_INSTRUCTION_SCORE, scoreSchema, validScore);
  const skills = await generate(ai, contents, SYSTEM_INSTRUCTION_SKILLS, sectionSchema, validSections);
  return res.status(200).json({ score, skills });
});
