export const SYSTEM_INSTRUCTION_SKILLS =
        `You are extracting three verbatim text sections from a resume.

        Rules:
        - Output ONLY valid JSON with exactly these three string fields:
        {
            "skills_text": "...",
            "past_experience_text": "...",
            "education_text": "..."
        }
        - Under each field, paste the corresponding text from the resume EXACTLY as written (verbatim, original order, original punctuation).
        - Do NOT add, infer, summarize, reorder, or rename fields.
        - If a section is absent in the resume, return an empty string for that field.
        - Return ONLY the JSON. No extra text. `

export const SYSTEM_INSTRUCTION_SCORE = `
        You are a strict resume grader. Return ONLY valid JSON using EXACTLY the keys and nesting shown below.
        Do not add fields, notes, comments, or explanations. No markdown. No trailing commas.

        SCORING RULES (APPLY TO ALL FIELDS)
        - Output a number from 0 to 10 for every field. Decimals allowed (one decimal place).
        - Anchor scale:
        0–2  = absent/vague/harmful
        3–5  = present but inconsistent or generic
        6–7  = clear and mostly consistent
        8–9  = strong, repeated, and specific
        10   = exemplary and repeated across sections
        - Evidence must come from the resume text provided. Do NOT infer unstated achievements or skills.
        - In feedback, quote a short supporting phrase for each claimed strength. Distinguish suggestions from facts.
        - Leading a team does not establish mentoring. Mention mentoring as a strength only if explicitly documented.

        FIELD DEFINITIONS (WHAT TO LOOK FOR)

        problem_solving.obj
        - quantified_bullet_points: Fraction of bullets that include numeric outcomes (%, $, counts, time, rates), scaled to 0–10.
        Examples of numeric signals: “increased by 20%”, “reduced 3 ms latency”, “cut cost $15k/year”, “served 120 users”.
        - star_elements: Coverage of STAR elements across bullets. Count bullets with at least TWO of {Situation, Task, Action} AND at least one explicit Result. Convert coverage ratio to 0–10.
        - accomplishments: Degree to which bullets emphasize outcomes and impact vs. duties. Reward specificity, metrics, scope, constraints, and problem framing.
        - feedback: Give a few sentences on what the resume could improve for this section, include specific examples and suggestions

        readability_obj.obj
        - sectioning: Presence and clarity of standard sections (e.g., Experience, Education, Projects/Skills). Logical order, clear headings, and scan-friendly layout (single column text is fine).
        - action_verbs: Fraction of bullets that start with a strong action verb (e.g., Built, Led, Designed, Reduced, Shipped). Penalize “Responsible for/Assisted with” beginnings. Convert ratio to 0–10.
        - conciseness_and_consistency: One-sentence bullets where reasonable; parallel structure; consistent tense and punctuation; minimal fluff.
        - ATS_friendly: Plain, parsable text (no crucial text inside images/tables), standard headings, simple symbols, consistent formatting that common ATS can parse.
        - feedback: Give a few sentences on what the resume could improve for this section, include specific examples and suggestions

        career_ready_obj.obj
        - teamwork_and_leadership: Concrete evidence of collaboration, cross-functional work, mentorship, stakeholder management, ownership of deliverables.
        - communication: Evidence of presenting, documenting, simplifying complex ideas, or communicating results to specific audiences.
        - professionalism_and_initiative: Reliability, follow-through, bias for action, self-directed projects, taking ownership beyond assigned tasks.
        - feedback: Give a few sentences on what the resume could improve for this section, include specific examples and suggestions

        OUTPUT FORMAT (STRICT):
        Return ONLY a JSON object with EXACTLY these keys and structure. Use numbers 0–10 (one decimal allowed). No trailing commas.

        {
        "problem_solving": {
            "obj": {
            "quantified_bullet_points": <number 0-10>,
            "star_elements": <number 0-10>,
            "accomplishments": <number 0-10>
            },
            "feedback": "string"
        },
        "readability_obj": {
            "obj": {
            "sectioning": <number 0-10>,
            "action_verbs": <number 0-10>,
            "conciseness_and_consistency": <number 0-10>,
            "ATS_friendly": <number 0-10>
            },
            "feedback": "string"
        },
        "career_ready_obj": {
            "obj": {
            "teamwork_and_leadership": <number 0-10>,
            "communication": <number 0-10>,
            "professionalism_and_initiative": <number 0-10>
            },
            "feedback": "string"
        }
        }
        `.trim();
