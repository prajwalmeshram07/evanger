const path = require('path');

const AI_SERVICE_URL = (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');

const DEFAULT_WEIGHTS = {
  visual: Number(process.env.LF_WEIGHT_VISUAL ?? 0.75),
  category: Number(process.env.LF_WEIGHT_CATEGORY ?? 0.10),
  color: Number(process.env.LF_WEIGHT_COLOR ?? 0.05),
  description: Number(process.env.LF_WEIGHT_DESCRIPTION ?? 0.05),
  context: Number(process.env.LF_WEIGHT_CONTEXT ?? 0.05)
};

function normalizeWeights(custom = {}) {
  const raw = {
    visual: Number(custom.visual ?? DEFAULT_WEIGHTS.visual),
    category: Number(custom.category ?? DEFAULT_WEIGHTS.category),
    color: Number(custom.color ?? DEFAULT_WEIGHTS.color),
    description: Number(custom.description ?? DEFAULT_WEIGHTS.description),
    context: Number(custom.context ?? DEFAULT_WEIGHTS.context)
  };
  const sum = raw.visual + raw.category + raw.color + raw.description + raw.context;
  if (!Number.isFinite(sum) || sum <= 0) {
    throw new Error('Ranking weights must sum to a positive number');
  }
  return {
    visual: raw.visual / sum,
    category: raw.category / sum,
    color: raw.color / sum,
    description: raw.description / sum,
    context: raw.context / sum
  };
}

function resolveDiskPaths(imageUrls = []) {
  const publicRoot = path.join(__dirname, '../public');
  return imageUrls
    .map((u) => {
      if (!u) return null;
      const clean = u.replace(/^\/+/, '');
      return path.join(publicRoot, clean);
    })
    .filter(Boolean);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || data.error || `AI service HTTP ${res.status}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

exports.getAIHealth = async () => {
  try {
    const data = await fetchWithTimeout(`${AI_SERVICE_URL}/health`, { method: 'GET' }, 4000);
    return { reachable: true, ...data };
  } catch (err) {
    return { reachable: false, error: err.message, weights: DEFAULT_WEIGHTS };
  }
};

exports.generateEmbeddingForImageUrls = async (imageUrls = []) => {
  const diskPaths = resolveDiskPaths(imageUrls);
  if (diskPaths.length === 0) {
    throw new Error('No image paths provided for embedding generation');
  }
  const data = await fetchWithTimeout(
    `${AI_SERVICE_URL}/embed-paths`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image_paths: diskPaths })
    },
    30000
  );
  if (!Array.isArray(data.embedding) || data.embedding.length === 0) {
    throw new Error('Local AI service returned empty embedding');
  }
  return data.embedding;
};

function tokenize(text) {
  if (!text) return new Set();
  return new Set((String(text).toLowerCase().match(/[a-z0-9]+/g) || []));
}

function jaccard(a, b) {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) {
    if (tb.has(t)) inter += 1;
  }
  const union = ta.size + tb.size - inter;
  return union > 0 ? inter / union : 0;
}

function exactOrPartial(a, b) {
  const sa = String(a || '').trim().toLowerCase();
  const sb = String(b || '').trim().toLowerCase();
  if (!sa || !sb) return 0;
  if (sa === sb) return 1;
  if (sa.includes(sb) || sb.includes(sa)) return 0.75;
  return jaccard(sa, sb);
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return null;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom <= 1e-12) return 0;
  return dot / denom;
}

exports.rankFoundCandidatesLocal = (lostItem, foundItems = [], customWeights = {}, topK = 5) => {
  const w = normalizeWeights(customWeights);
  const qText = `${lostItem.title || ''} ${lostItem.brand || ''} ${lostItem.description || ''}`;
  const scored = [];

  for (const cand of foundItems) {
    const rawCosine = cosineSimilarity(lostItem.embedding, cand.embedding);
    if (rawCosine === null) continue;

    const visualScore = Math.max(0, Math.min(1, rawCosine < 0 ? (rawCosine + 1) / 2 : rawCosine));
    const categoryScore = exactOrPartial(lostItem.category, cand.category);
    const colorScore = exactOrPartial(lostItem.color, cand.color);
    const cText = `${cand.title || ''} ${cand.brand || ''} ${cand.description || ''}`;
    const descScore = jaccard(qText, cText);

    const eventMatch =
      lostItem.eventId && cand.eventId && String(lostItem.eventId) === String(cand.eventId) ? 1 : 0;
    const locScore = exactOrPartial(lostItem.location, cand.foundLocation);
    const contextScore =
      lostItem.eventId && cand.eventId ? 0.6 * eventMatch + 0.4 * locScore : locScore;

    const totalScore =
      w.visual * visualScore +
      w.category * categoryScore +
      w.color * colorScore +
      w.description * descScore +
      w.context * contextScore;

    scored.push({
      foundItemId: String(cand._id),
      score: Math.round(totalScore * 10000) / 100,
      rawCosine: Math.round(rawCosine * 10000) / 10000,
      breakdown: {
        visual: Math.round(visualScore * 10000) / 100,
        category: Math.round(categoryScore * 10000) / 100,
        color: Math.round(colorScore * 10000) / 100,
        description: Math.round(descScore * 10000) / 100,
        context: Math.round(contextScore * 10000) / 100
      }
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return {
    matches: scored.slice(0, topK),
    weights: w
  };
};

exports.rankFoundCandidates = async (lostItem, foundItems = [], customWeights = {}, topK = 5) => {
  if (!Array.isArray(lostItem.embedding) || lostItem.embedding.length === 0) {
    throw new Error('Lost item does not have a valid AI image embedding');
  }
  const eligible = foundItems.filter(
    (f) => Array.isArray(f.embedding) && f.embedding.length === lostItem.embedding.length
  );
  if (eligible.length === 0) {
    return { matches: [], weights: normalizeWeights(customWeights), engine: 'local-openclip' };
  }

  const normalizedWeights = normalizeWeights(customWeights);

  try {
    const data = await fetchWithTimeout(
      `${AI_SERVICE_URL}/rank`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: {
            embedding: lostItem.embedding,
            category: lostItem.category,
            color: lostItem.color,
            brand: lostItem.brand || '',
            title: lostItem.title,
            description: lostItem.description,
            location: lostItem.location,
            eventId: lostItem.eventId ? String(lostItem.eventId._id || lostItem.eventId) : null
          },
          candidates: eligible.map((c) => ({
            id: String(c._id),
            embedding: c.embedding,
            category: c.category,
            color: c.color,
            brand: c.brand || '',
            title: c.title,
            description: c.description,
            foundLocation: c.foundLocation,
            eventId: c.eventId ? String(c.eventId._id || c.eventId) : null
          })),
          weights: normalizedWeights,
          top_k: topK
        })
      },
      15000
    );
    return {
      matches: data.matches || [],
      weights: data.weights || normalizedWeights,
      engine: 'openclip-fastapi'
    };
  } catch (err) {
    // Fallback to deterministic cosine + metadata ranking on stored OpenCLIP embeddings
    const localResult = exports.rankFoundCandidatesLocal(
      lostItem,
      eligible,
      normalizedWeights,
      topK
    );
    return { ...localResult, engine: 'node-cosine-fallback', warning: err.message };
  }
};

exports.DEFAULT_WEIGHTS = DEFAULT_WEIGHTS;
exports.normalizeWeights = normalizeWeights;
