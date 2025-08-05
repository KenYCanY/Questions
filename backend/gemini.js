import axios from "axios";
import dotenv from "dotenv";

// Load .env.gemini or fallback to .env
const result = dotenv.config({ path: ".env.gemini" });
if (result.error) {
  const fallback = dotenv.config();
  if (fallback.error) {
    console.error("Failed to load .env.gemini or .env:", fallback.error.message);
  } else {
    console.log("🔄 Loaded fallback .env file");
  }
}

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY?.trim()) {
  console.error("GEMINI_API_KEY is missing! Check your .env.gemini or .env file.");
  process.exit(1);
}

const GEMINI_API_URL =
  process.env.GEMINI_API_URL ||
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent";

const retry = async (fn, retries = 3, delay = 1000) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === retries - 1) throw err;
      console.warn(`⚠️ Retry ${i + 1} failed: ${err.message}`);
      await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
    }
  }
};

export async function callGemini(prompt) {
  try {
    const res = await retry(() =>
      axios.post(
        GEMINI_API_URL,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3 },
        },
        {
          params: { key: GEMINI_API_KEY },
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    return (
      res.data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No Gemini response"
    );
  } catch (error) {
    console.error("Gemini API error:", error.message || error.toString());
    if (error.response?.data) {
      console.error("Gemini API error response:", error.response.data);
    }
    return `Gemini Error: ${error.message || "Unknown error"}`;
  }
}
