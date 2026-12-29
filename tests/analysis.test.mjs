import test from "node:test";
import assert from "node:assert/strict";
import resume from "../api/gemini/extractScoreAndSkills.js";
import job from "../api/gemini/extractSkills.js";
import embed from "../api/gemini/embedSkills.js";
import { scoreSchema } from "../src/analysisSchema.js";
import { analyzeResume, extractSections, embedSkills, rankResumes } from "../src/analysisClient.js";

process.env.GEMINI_API_KEY = "mock";
const sections = { skills_text: "Python", past_experience_text: "Built APIs", education_text: "CS" };
const score = Object.fromEntries(Object.entries(scoreSchema.properties).map(([key, group]) =>
  [key, { feedback: "Add metrics", obj: Object.fromEntries(group.properties.obj.required.map(k => [k, 7])) }]));
const body = { base64pdf: "JVBERi0=", prompt: "Python developer", skillsJson: sections };
const run = handler => handler({ method: "POST", body }, {
  status(code) { return { json: data => ({ code, data }) }; }
});
const generated = text => Response.json({ candidates: [{ content: { parts: [{ text }] } }] });

test("SDK sends rubric, JSON schema and model for both resume requests and job", async () => {
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push([String(url), JSON.parse(options.body)]);
    return generated(JSON.stringify(requests.length === 1 ? score : sections));
  };
  assert.deepEqual(await run(resume), { code: 200, data: { score, skills: sections } });
  assert.deepEqual(await run(job), { code: 200, data: sections });
  assert.equal(requests.length, 3);
  for (const [url, payload] of requests) {
    assert.match(url, /gemini-3\.5-flash-lite:generateContent/);
    assert.ok(payload.systemInstruction.parts[0].text);
    assert.deepEqual(Object.keys(payload.generationConfig).sort(), ["responseJsonSchema", "responseMimeType"]);
    assert.equal(payload.generationConfig.responseMimeType, "application/json");
  }
  assert.match(requests[0][1].systemInstruction.parts[0].text, /quantified_bullet_points/);
});

test("invalid outputs fail without echoing contents", async () => {
  for (const text of ["", "private", "{}", "null", JSON.stringify({ ...sections, skills_text: [] }),
    JSON.stringify({ ...sections, skills_text: "", education_text: "", past_experience_text: " " })]) {
    global.fetch = async () => generated(text);
    const result = await run(job);
    assert.equal(result.code, 502);
    assert.doesNotMatch(JSON.stringify(result), /private/);
  }
  const bad = structuredClone(score);
  bad.problem_solving.obj.star_elements = 11;
  global.fetch = async () => generated(JSON.stringify(bad));
  assert.equal((await run(resume)).code, 502);
});

test("missing sections keep their position and invalid vectors fail", async () => {
  global.fetch = async () => Response.json({ embeddings: [{ values: [1,0] }, { values: [0,1] }] });
  assert.equal((await run(embed)).code, 502);
  const result = await embed({ method: "POST", body: { skillsJson: { ...sections, past_experience_text: "" } } },
    { status: code => ({ json: data => ({ code, data }) }) });
  assert.deepEqual(result, { code: 200, data: [[1,0], null, [0,1]] });
});

test("client stops on HTTP errors, malformed JSON and invalid data", async () => {
  for (const status of [401,429,500,503,200]) {
    global.fetch = async () => new Response("private", { status });
    const pattern = status === 429 ? /Rate limit/ : /failed/;
    await assert.rejects(extractSections("Python"), pattern);
    await assert.rejects(embedSkills(sections), pattern);
    await assert.rejects(analyzeResume("pdf"), pattern);
  }
  for (const value of [[], [[0],[1],[1]], [[1],[1,2],[1]], [[1],["2"],[1]]]) {
    global.fetch = async () => Response.json(value);
    await assert.rejects(embedSkills(sections), /Embedding/);
  }
});

test("match ranks aligned vectors first and excludes incompatible rows", () => {
  const rows = ["[0,1]", "[1,0]", "[1]", "bad", null].map(skills_vec => ({ skills_vec }));
  assert.deepEqual(rankResumes(rows, [[1,0],null,null]).map(r => r._score), [1,0]);
});

test("provider rate limits and embedding outages are safe errors", async () => {
  for (const status of [429, 503]) {
    global.fetch = async () => Response.json({ error: { code: status, message: "private" } }, { status });
    const result = await run(embed);
    assert.equal(result.code, status === 429 ? 429 : 502);
    assert.doesNotMatch(JSON.stringify(result), /private/);
  }
});
