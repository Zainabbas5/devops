const Groq = require('groq-sdk');
const Project = require('../models/Project');

/* ── Per-user in-memory rate limiter ─────────────────────────────── */
const AI_RATE_LIMIT  = 10;                // max requests per window
const AI_RATE_WINDOW = 60 * 60 * 1000;   // 1 hour in ms
const aiRateLimits   = new Map();

function checkRateLimit(userId) {
  const key = String(userId);
  const now  = Date.now();
  const rec  = aiRateLimits.get(key);

  if (!rec || now > rec.resetAt) {
    aiRateLimits.set(key, { count: 1, resetAt: now + AI_RATE_WINDOW });
    return { allowed: true, remaining: AI_RATE_LIMIT - 1 };
  }
  if (rec.count >= AI_RATE_LIMIT) {
    const retryAfterMinutes = Math.ceil((rec.resetAt - now) / 60000);
    return { allowed: false, retryAfterMinutes };
  }
  rec.count++;
  return { allowed: true, remaining: AI_RATE_LIMIT - rec.count };
}

/* ── Groq call with one retry on bad JSON ────────────────────────── */
async function callGroq(client, messages, attempt = 1) {
  const completion = await client.chat.completions.create({
    model: 'openai/gpt-oss-120b',
    max_tokens: 1024,
    messages,
    temperature: 0.4,
  });

  let text = completion.choices[0].message.content.trim();
  // Strip markdown code fences if the model wraps the JSON
  text = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

  try {
    return JSON.parse(text);
  } catch {
    if (attempt < 2) {
      // Retry with an explicit correction instruction
      return callGroq(client, [
        ...messages,
        { role: 'assistant', content: text },
        {
          role: 'user',
          content: 'Your previous response was not valid JSON. Return ONLY the raw JSON object — no markdown, no explanation.',
        },
      ], 2);
    }
    throw new Error('AI returned invalid JSON after retry');
  }
}

/* ── Element metadata ────────────────────────────────────────────── */
const ELEMENT_META = {
  tree:     { icon: '🌳', color: '#2D5A1E', size: 44 },
  shrub:    { icon: '🌿', color: '#3B8C34', size: 32 },
  flower:   { icon: '🌸', color: '#E91E8C', size: 22 },
  grass:    { icon: '🌱', color: '#5D9E48', size: 50 },
  rose:     { icon: '🌹', color: '#C0392B', size: 28 },
  palm:     { icon: '🌴', color: '#1A6B2F', size: 40 },
  pathway:  { icon: '🟫', color: '#9E8B6E', size: 22 },
  pond:     { icon: '💧', color: '#1565C0', size: 44 },
  bench:    { icon: '🪑', color: '#8B6B45', size: 28 },
  fountain: { icon: '⛲', color: '#2980B9', size: 32 },
  fence:    { icon: '🟧', color: '#A0522D', size: 22 },
  light:    { icon: '💡', color: '#F1C40F', size: 18 },
  shed:     { icon: '🏚️', color: '#795548', size: 40 },
  patio:    { icon: '⬜', color: '#B0BEC5', size: 50 },
  compost:  { icon: '🟩', color: '#558B2F', size: 26 },
  gazebo:   { icon: '⛺', color: '#BCAAA4', size: 44 },
  pool:     { icon: '🏊', color: '#1E88E5', size: 50 },
  pergola:  { icon: '🏗️', color: '#A1887F', size: 44 },
  birdbath: { icon: '🐦', color: '#64B5F6', size: 26 },
  firepit:  { icon: '🔥', color: '#FF5722', size: 30 },
  veggie:   { icon: '🥦', color: '#388E3C', size: 36 },
};

const PLANT_KINDS = ['tree', 'palm', 'shrub', 'rose', 'flower', 'grass'];
const LEGACY_PX_SIZE = 40; // the old hand-drawn icon sizes below were tuned in px at 40px/metre

/* POST /api/ai/design */
const generateDesign = async (req, res) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    return res.status(400).json({
      message: 'Groq API key not configured. Add GROQ_API_KEY to backend/.env — get a free key at https://console.groq.com',
    });
  }

  const rate = checkRateLimit(req.user._id);
  if (!rate.allowed) {
    return res.status(429).json({
      message: `AI rate limit reached. Try again in ${rate.retryAfterMinutes} minute${rate.retryAfterMinutes > 1 ? 's' : ''}.`,
    });
  }

  try {
    const { projectId, style, budget, preferences } = req.body;

    const project = await Project.findOne({ _id: projectId, user: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const { width, height } = project.dimensions;
    const climate = req.user.climateZone || 'temperate';
    const client  = new Groq({ apiKey });

    const userPrompt = `Design a ${style || 'cottage garden'} style lawn layout for:
- Lawn size: ${width}m wide × ${height}m deep
- Climate zone: ${climate}
- Budget: approximately Rs ${budget || 500}
- Special preferences: ${preferences || 'none'}

Rules:
- Place 10-16 elements thoughtfully (trees near edges, pathways through the space, flowers in clusters)
- Keep all elements inside the lawn: x between 0.5 and ${width - 0.5}, y between 0.5 and ${height - 0.5}
- Vary element types — don't use only one type
- Choose plants suitable for ${climate} climate

Available element IDs: tree, shrub, flower, grass, rose, palm, pathway, pond, bench, fountain, fence, light, shed, patio, compost, gazebo, pool, pergola, birdbath, firepit, veggie

Return ONLY this exact JSON structure, no markdown, no explanation:
{"elements":[{"id":"tree","name":"Oak Tree","x_m":1.5,"y_m":1.5},{"id":"flower","name":"Lavender","x_m":3.0,"y_m":0.8}]}`;

    const parsed = await callGroq(client, [
      {
        role: 'system',
        content: 'You are a professional garden designer. Generate realistic lawn layouts as JSON. Return ONLY valid JSON, no markdown, no explanation.',
      },
      { role: 'user', content: userPrompt },
    ]);

    if (!parsed.elements || !Array.isArray(parsed.elements)) {
      throw new Error('Invalid response structure from AI');
    }

    // Elements come back in the designer's v2 item shape (plain meters, no
    // canvas-pixel math) so the frontend can drop them straight onto the
    // canvas. The `id` here is only a temporary React key for the preview
    // list — the designer store assigns its own id when the user applies it.
    const elements = parsed.elements.map((el, i) => {
      const kind = ELEMENT_META[el.id] ? el.id : 'shrub';
      const meta = ELEMENT_META[kind];
      return {
        id: `ai_${i}`,
        type: PLANT_KINDS.includes(kind) ? 'plant' : 'object',
        kind,
        name: el.name || kind,
        icon: meta.icon,
        x: +Math.max(0.5, Math.min(el.x_m ?? 1, width - 0.5)).toFixed(2),
        y: +Math.max(0.5, Math.min(el.y_m ?? 1, height - 0.5)).toFixed(2),
        size: +(meta.size / LEGACY_PX_SIZE).toFixed(2),
        rotation: 0,
        scale: 1,
        label: '',
      };
    });

    res.json({ elements, style, climate, projectName: project.name });
  } catch (err) {
    console.error('AI design error:', err.message);
    res.status(500).json({ message: 'AI design failed: ' + err.message });
  }
};

/* POST /api/ai/plant-advice */
const plantAdvice = async (req, res) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    return res.status(400).json({ message: 'Groq API key not configured.' });
  }

  const rate = checkRateLimit(req.user._id);
  if (!rate.allowed) {
    return res.status(429).json({
      message: `AI rate limit reached. Try again in ${rate.retryAfterMinutes} minute${rate.retryAfterMinutes > 1 ? 's' : ''}.`,
    });
  }

  try {
    const { plantName, climateZone, soilType, sunAvailability } = req.body;
    if (!plantName || typeof plantName !== 'string') {
      return res.status(400).json({ message: 'plantName is required' });
    }

    const client = new Groq({ apiKey });

    const prompt = `Provide practical plant care advice for "${plantName}" in these conditions:
- Climate zone: ${climateZone || req.user.climateZone || 'temperate'}
- Soil type: ${soilType || 'standard garden soil'}
- Sun availability: ${sunAvailability || 'full sun'}

Return ONLY this exact JSON (no markdown, no explanation):
{
  "careInstructions": "2-3 sentence care summary",
  "wateringSchedule": "specific watering frequency and amount",
  "commonProblems": ["problem 1", "problem 2", "problem 3"],
  "companionPlants": ["plant 1", "plant 2", "plant 3"]
}`;

    const advice = await callGroq(client, [
      {
        role: 'system',
        content: 'You are an expert horticulturalist. Provide concise, practical plant care advice as JSON. Return ONLY valid JSON.',
      },
      { role: 'user', content: prompt },
    ]);

    res.json({
      careInstructions: advice.careInstructions || '',
      wateringSchedule: advice.wateringSchedule || '',
      commonProblems:   Array.isArray(advice.commonProblems)   ? advice.commonProblems   : [],
      companionPlants:  Array.isArray(advice.companionPlants)  ? advice.companionPlants  : [],
    });
  } catch (err) {
    console.error('Plant advice error:', err.message);
    res.status(500).json({ message: 'Failed to get plant advice: ' + err.message });
  }
};

/* POST /api/ai/chat ─────────────────────────────────────────────
   Conversational plant-care assistant.
   Body: { message: string, history: [{role, content}] }
   Returns: { reply: string } */
const chat = async (req, res) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    return res.status(400).json({
      message: 'Groq API key not configured. Add GROQ_API_KEY to backend/.env — get a free key at https://console.groq.com',
    });
  }

  const rate = checkRateLimit(req.user._id);
  if (!rate.allowed) {
    return res.status(429).json({
      message: `AI rate limit reached. Try again in ${rate.retryAfterMinutes} minute${rate.retryAfterMinutes > 1 ? 's' : ''}.`,
    });
  }

  try {
    const { message, history = [] } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const client = new Groq({ apiKey });

    const messages = [
      {
        role: 'system',
        content:
          'You are a helpful plant care and lawn design expert. Give practical, specific advice about plants, lawn care, landscaping, and garden maintenance. Keep answers concise (2-4 sentences). If asked something unrelated to plants or gardens, politely redirect.',
      },
      // Include sanitised conversation history (last 10 turns for context)
      ...history
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-10)
        .map((m) => ({ role: m.role, content: String(m.content) })),
      { role: 'user', content: message.trim() },
    ];

    const completion = await client.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      max_tokens: 512,
      temperature: 0.7,
      messages,
    });

    const reply = completion.choices[0].message.content.trim();
    res.json({ reply });
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(500).json({ message: 'Chat failed: ' + err.message });
  }
};

module.exports = { generateDesign, plantAdvice, chat };
