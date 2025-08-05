// classifying_prompt.js

import { callGemini } from "./gemini.js";

const QUESTION_TYPES = [
  "WH_QUESTION",
  "YES_NO_QUESTION",
  "ONE_WORD_ANSWER",
  "DESCRIPTIVE_QUESTION",
  "ANALYTIC_QUESTION",
  "OPINION_BASED_QUESTION",
  "PROCEDURAL_QUESTION",
  "DEFINITION_QUESTION",
  "COMPARATIVE_QUESTION",
];

const classifyPromptType = async (userPrompt) => {
  if (!userPrompt || typeof userPrompt !== "string" || userPrompt.trim() === "") {
    console.error("Invalid or empty user prompt provided.");
    return "DESCRIPTIVE_QUESTION";
  }

  const classificationPrompt = `Classify the following user query into one of these categories: ${QUESTION_TYPES.join(", ")}. Respond with ONLY the category name. If none fit perfectly, choose the closest.\n\nUser Query: "${userPrompt.trim()}"\nCategory:`;

  try {
    const response = await callGemini(classificationPrompt);
    const classifiedType = response.trim().toUpperCase();

    if (QUESTION_TYPES.includes(classifiedType)) {
      return classifiedType;
    } else {
      console.error(`API classified as unknown type: ${classifiedType}. Defaulting to DESCRIPTIVE_QUESTION.`);
      return "DESCRIPTIVE_QUESTION";
    }
  } catch (error) {
    console.error("Error during prompt classification:", error.message);
    return "DESCRIPTIVE_QUESTION";
  }
};

export default classifyPromptType;
