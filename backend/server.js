import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
dotenv.config();

import { callGroq } from "./groq.js";
import { callGemini } from "./gemini.js";
import { markdownToCleanHtml } from "./format.js";
import classifyPromptType from "./classifying_prompt.js";
import { constructEnhancedPrompt } from "./enhancing_prompt.js";
import * as embedding from "./embedding_cosine.js";

// Original Q&A pairs for direct comparison
const originals = {
  "What is the capital of France?": "Paris",
  "Who wrote '1984'?": "George Orwell",
  "What is an agent in AI?": "An agent is an entity that perceives its environment through sensors and acts upon it through actuators.",
  "What is a rational agent?": "A rational agent chooses actions that maximize its expected performance measure, given its knowledge and percepts.",
  "What are the components of an agent?": "The components include sensors, actuators, and a controller that maps percept sequences to actions.",
  "Do you think AI should prioritize human-centered design?": "Yes, AI should prioritize human-centered design to ensure technology aligns with human values and minimizes harm.",
  "Should AI systems always be explainable?": "In high-stakes domains, yes; explainability builds trust and allows humans to verify AI’s decisions.",
  "Is deep learning overrated compared to traditional AI techniques?": "It depends; while deep learning is powerful, traditional methods still excel in structured and logic-based tasks.",
  // Add more Q&A pairs as needed
};

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.post("/ask", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt?.trim()) {
    return res.status(400).json({ error: "Prompt is required" });
  }

  const cleaned = prompt.trim();
  const classified = await classifyPromptType(cleaned);
  const enhanced = constructEnhancedPrompt(cleaned, classified);

  const [gemini, groq] = await Promise.all([
    callGemini(enhanced),
    callGroq(enhanced),
  ]);

  const similarities = [];
  const available = Boolean(embedding.embedderInstance());

  if (
    available &&
    gemini && !gemini.startsWith("Gemini Error") &&
    groq  && !groq.startsWith("Groq Error")
  ) {
    try {
      const embGem = await embedding.getEmbedding(gemini);
      const embGroq = await embedding.getEmbedding(groq);
      const score = embedding.calculateCosineSimilarity(embGem, embGroq);
      similarities.push({ pair: "gemini-groq", score: parseFloat(score.toFixed(2)) });

      // If original answer exists for this prompt, compute two more scores
      const originalAnswer = originals[cleaned];
      if (originalAnswer) {
        const embOrig = await embedding.getEmbedding(originalAnswer);

        const scoreGo = embedding.calculateCosineSimilarity(embGroq, embOrig);
        similarities.push({ pair: "groq-original", score: parseFloat(scoreGo.toFixed(2)) });

        const scoreGe = embedding.calculateCosineSimilarity(embGem, embOrig);
        similarities.push({ pair: "gemini-original", score: parseFloat(scoreGe.toFixed(2)) });
      }
    } catch (err) {
      similarities.push({ pair: "gemini-groq", error: err.message });
    }
  } else {
    similarities.push({
      pair: "gemini-groq",
      error: available ? "Invalid API responses" : "Embedding not loaded",
    });
  }

  res.json({
    gemini: markdownToCleanHtml(gemini || "*No response*"),
    groq:   markdownToCleanHtml(groq   || "*No response*"),
    cosine_similarity: similarities,
  });
});

(async () => {
  try {
    console.log("⏳ Waiting for embedding model to load…");
    await embedding.modelLoadedPromise;
    console.log("Embedding model ready:", Boolean(embedding.embedderInstance()));
    console.log("Starting server on port", PORT);

    const server = app.listen(PORT, () =>
      console.log(`🚀 Server running at http://localhost:${PORT}`)
    );

    server.on("error", (err) => {
      console.error("Listen error:", err);
      process.exit(1);
    });
  } catch (err) {
    console.error("Initialization error:", err);
    process.exit(1);
  }
})();
