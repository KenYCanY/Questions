import Groq from "groq-sdk";
import dotenv from "dotenv";
dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function callGroq(prompt) {
  const cleanedPrompt = prompt?.trim();
  if (!cleanedPrompt) return "Groq Error: Prompt is empty";

  try {
    const response = await groq.chat.completions.create({
      model: "deepseek-r1-distill-llama-70b", 
      messages: [
        {
          role: "user",
          content: cleanedPrompt,
        },
      ],
    });

    const content = response?.choices?.[0]?.message?.content;
    if (!content || typeof content !== "string") {
      console.error("Groq returned an invalid response:", response);
      return "Groq Error: Invalid response structure";
    }

    return content.trim();
  } catch (err) {
    console.error("Groq Error:", err.message || err.toString());
    if (err.response) {
      console.error("Groq Full Error Response:", err.response.data);
    }
    return `Groq Error: ${err.message || "Unknown error"}`;
  }
}
