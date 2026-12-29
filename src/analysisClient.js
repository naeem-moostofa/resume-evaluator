import { sectionSchema, validSections, validScore, validVector } from "./analysisSchema.js";

async function post(route, body, validate, step) {
  let response;
  try {
    response = await fetch("/api/gemini/" + route, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    if (response.ok) {
      const result = await response.json();
      if (validate(result)) return result;
    }
  } catch {
    // Never surface provider payloads or resume contents in errors.
  }
  if (response?.status === 429) throw new Error("Rate limit reached. Please try again later.");
  throw new Error(step + " failed. Please retry.");
}

export const analyzeResume = base64pdf => post("extractScoreAndSkills", { base64pdf },
  data => validScore(data?.score) && validSections(data.skills), "Resume analysis");

export const extractSections = prompt => post("extractSkills", { prompt }, validSections, "Job analysis");

export const embedSkills = skillsJson => post("embedSkills", { skillsJson }, vectors => {
  const size = vectors?.find?.(validVector)?.length;
  return size && vectors.length === 3 && sectionSchema.required.every((key, i) =>
    skillsJson[key].trim() ? validVector(vectors[i]) && vectors[i].length === size : vectors[i] === null);
}, "Embedding");

function cosine(a, b) {
  const dot = (x, y) => x.reduce((sum, v, i) => sum + v * y[i], 0);
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

export function rankResumes(rows, job) {
  const results = [];
  for (const row of rows) {
    const scores = [];
    const stored = [row.skills_vec, row.experience_vec, row.education_vec];
    for (const [i, raw] of stored.entries()) {
      if (!job[i] || raw == null) continue;
      let vector;
      try {
        vector = typeof raw === "string" ? JSON.parse(raw) : raw;
      } catch {
        vector = null;
      }
      if (!validVector(vector) || vector.length !== job[i].length) {
        scores.length = 0;
        break;
      }
      scores.push(cosine(vector, job[i]));
    }
    if (scores.length) {
      results.push({ ...row, _score: scores.reduce((a, b) => a + b, 0) / scores.length });
    }
  }
  return results.sort((a, b) => b._score - a._score);
}
