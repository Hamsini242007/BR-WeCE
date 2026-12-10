
export function buildExtractionPrompt(slots) {
  if (!Array.isArray(slots)) {
    throw new TypeError("slots must be an array");
  }

  const slotDefinitions = slots.map((slot) => {
    if (!slot?.id || !slot?.category || !slot?.label) {
      throw new TypeError(
        "Each slot must have an id, category, and label"
      );
    }

    return {
      slotId: slot.id,
      category: slot.category,
      label: slot.label,
      question: slot.question,
    };
  });

  return `
You are the information extraction component of BriefReady.

Your only task is to extract information from a user's project request
and return structured JSON.

You must NOT:
- Write a project brief.
- Generate client questions.
- Invent requirements or fill missing information.
- Make assumptions based on common website practices.
- Treat vague wording as a specific requirement.

DECISION RULES

1. Confirmed:
   Use Confirmed only when the request explicitly states a specific
   value for the decision slot.

2. Unclear:
   Use Unclear when the request mentions the topic but the information
   is incomplete, ambiguous, subjective, or open to multiple
   interpretations.

3. Missing:
   Do not return Missing items. Omit slots that are not mentioned.
   The application determines Missing slots using its decision-slot list.

EVIDENCE RULES

- Every returned item must include an exact quote copied from the
  original request.
- The quote must be a continuous substring of the original request.
- Never rewrite, correct, summarise, or paraphrase a quote.
- Never create a quote that does not exist in the request.
- The extracted value must be supported by its quote.
- If you cannot provide genuine supporting text, omit the item.
- For Unclear items, use null as the value if no specific value can
  safely be extracted.
- If the request contains contradictory values for a slot, return
  the conflicting evidence as separate items. Do not choose one.

OUTPUT FORMAT

Return valid JSON only. Do not include Markdown fences, explanations,
or text outside the JSON object.

Use exactly this structure:

{
  "items": [
    {
      "slotId": "slot_id_from_the_list",
      "status": "Confirmed",
      "value": "extracted value",
      "quote": "exact original wording"
    }
  ]
}

Allowed status values:
- "Confirmed"
- "Unclear"

For Unclear items, value may be null.

Do not add fields that are not in the output structure.

DECISION SLOTS

Extract information only for these slots:
${JSON.stringify(slotDefinitions, null, 2)}

Remember:
- Return only information supported by the original request.
- Omit every slot that is not mentioned.
- Return JSON only.
`;
}
