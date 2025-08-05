// embedding.js (or .mjs, or with "type": "module" in package.json)

let pipeline;
let _embedderInstance = null;

// Promise resolves when model load completes (success or failure)
let modelLoadedResolve;
export const modelLoadedPromise = new Promise((resolve) => {
  modelLoadedResolve = resolve;
});

(async () => {
  try {
    console.log("Attempting to load @xenova/transformers...");
    const { pipeline: p } = await import("@xenova/transformers");
    pipeline = p;

    console.log("Loading model: Xenova/all-MiniLM-L6-v2...");
    _embedderInstance = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    );
    console.log("Model loaded successfully for embedding.");
  } catch (error) {
    console.error("Error loading embedding model:", error);
    _embedderInstance = null;
  } finally {
    modelLoadedResolve();
  }
})();

export const getEmbedding = async (text) => {
  if (!_embedderInstance) return new Array(384).fill(0);
  if (!text?.trim()) return new Array(384).fill(0);
  try {
    const { data } = await _embedderInstance(text, { pooling: "mean", normalize: true });
    return Array.from(data);
  } catch {
    return new Array(384).fill(0);
  }
};

export const calculateCosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    na += vecA[i] ** 2;
    nb += vecB[i] ** 2;
  }
  na = Math.sqrt(na);
  nb = Math.sqrt(nb);
  return na && nb ? dot / (na * nb) : 0;
};

export const embedderInstance = () => _embedderInstance;
