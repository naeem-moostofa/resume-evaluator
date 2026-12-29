import { endpoint } from "../../lib/gemini.js";
import { sectionSchema, validSections, validVector } from "../../src/analysisSchema.js";

export default endpoint(async (ai, { skillsJson }, res) => {
  if (!validSections(skillsJson)) return res.status(400).json({ error: "Invalid sections" });
  const sections = sectionSchema.required.map(k => skillsJson[k].trim());
  const contents = sections.filter(Boolean);
  // Preserve the model and SDK default dimensions used by existing resumes.
  const { embeddings } = await ai.models.embedContent({ model: "gemini-embedding-001", contents });
  if (embeddings?.length !== contents.length ||
      !embeddings.every(e => validVector(e.values) && e.values.length === embeddings[0].values.length)) {
    throw new Error("Invalid embeddings");
  }
  let i = 0;
  return res.status(200).json(sections.map(text => text ? embeddings[i++].values : null));
});
