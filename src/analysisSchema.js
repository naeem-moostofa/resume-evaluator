function object(properties) {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}

const string = { type: "string" };
const metric = { type: "number", minimum: 0, maximum: 10 };
function category(...keys) {
  return object({
    obj: object(Object.fromEntries(keys.map(key => [key, metric]))),
    feedback: string
  });
}

export const scoreSchema = object({
  problem_solving: category("quantified_bullet_points", "star_elements", "accomplishments"),
  readability_obj: category("sectioning", "action_verbs", "conciseness_and_consistency", "ATS_friendly"),
  career_ready_obj: category("teamwork_and_leadership", "communication", "professionalism_and_initiative")
});

export const sectionSchema = object({
  skills_text: string, past_experience_text: string, education_text: string
});

export function validSections(value) {
  const keys = sectionSchema.required;
  return !!value && Object.keys(value).length === keys.length &&
    keys.every(k => typeof value[k] === "string") && keys.some(k => value[k].trim());
}

export function validScore(value) {
  return !!value && Object.keys(value).length === scoreSchema.required.length &&
    scoreSchema.required.every(key => {
      const group = value[key];
      const keys = scoreSchema.properties[key].properties.obj.required;
      return typeof group?.feedback === "string" && group.feedback.trim() &&
        Object.keys(group).length === 2 && group.obj && Object.keys(group.obj).length === keys.length &&
        keys.every(k => Number.isFinite(group.obj[k]) && group.obj[k] >= 0 && group.obj[k] <= 10);
    });
}

export function validVector(v) {
  return Array.isArray(v) && v.length > 0 && v.every(Number.isFinite) && v.some(x => x !== 0);
}
