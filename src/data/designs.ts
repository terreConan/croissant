// System-design diagrams for the galaxy pages (drawn by src/components/Design.astro), and tools lists.
// Canvas is 1000 wide; x, y, w, h in those units. Edges: [from, to, label?, bend?], from/to = box or part id.
//
// DRAFTS: only Brown (the poster) and EchoLens (its site) come from real sources. Everything marked
// "draft" below is a reasonable engineering guess the user asked for on 2026-12-03 ("make one without
// info for now"), to be corrected by the user before it goes live.
import type { Design } from './work';

export const designs: Record<string, Design> = {
  // from the poster (public/work/harmonization.pdf)
  brown: {
    w: 1000, h: 540,
    nodes: [
      { id: 'data', label: 'POET v1.1', hue: 'violet', x: 20, y: 20, w: 300, h: 96, parts: [{ id: 'img', label: 'images, 10 classes' }, { id: 'mat', label: 'gaze fixations (.mat)' }] },
      { id: 'net', label: 'backbone', hue: 'blue', x: 400, y: 20, w: 260, h: 96, parts: [{ id: 'r50', label: 'ResNet50' }, { id: 'vit', label: 'ViT' }], note: 'TF & PyTorch on Kaggle GPUs (T4 ×2, P100)', noteAt: 'below' },
      { id: 'loss', label: 'harmonization loss', hue: 'green', x: 740, y: 20, w: 240, h: 200, dir: 'col', parts: [{ id: 'l1', label: 'λ₁ · pyramid alignment' }, { id: 'ce', label: 'cross-entropy' }, { id: 'l2', label: 'λ₂ · weight decay' }] },
      { id: 'gaze', label: 'human saliency', hue: 'teal', x: 20, y: 190, w: 300, h: 96, parts: [{ id: 'heat', label: 'gaze heatmaps' }, { id: 'std', label: 'standardize' }], note: 'eye tracking turned into maps of where people look', noteAt: 'below' },
      { id: 'sal', label: 'saliency + pyramids', hue: 'orange', x: 400, y: 190, w: 260, h: 96, parts: [{ id: 'pyr', label: 'Gaussian pyramids' }, { id: 'grad', label: 'model saliency' }] },
      { id: 'eval', label: 'evaluation', hue: 'red', x: 20, y: 370, w: 960, h: 96, parts: [{ id: 'rho', label: 'Spearman ρ vs gaze' }, { id: 'iou', label: 'IoU vs human masks' }, { id: 'acc', label: 'accuracy · precision · recall · F1' }, { id: 'cos', label: 'conv1 cosine similarity' }], note: 'ViT 93.8% → 96.1% accuracy; gaze alignment up to ~96% vs ~42%', noteAt: 'below' },
    ],
    edges: [
      ['data', 'net', 'images'], ['mat', 'heat'], ['heat', 'std'], ['std', 'pyr'], ['net', 'grad'], ['grad', 'pyr'],
      ['pyr', 'l1', 'both pyramids'], ['net', 'ce', 'logits'], ['loss', 'net', 'update weights', -50],
      ['grad', 'rho'], ['std', 'rho'], ['grad', 'iou'], ['net', 'acc', '', -200], ['net', 'cos', 'conv1'],
    ],
  },

  // from the EchoLens site; tracking and the cloud's two parts are draft
  conrad: {
    w: 1000, h: 460,
    nodes: [
      { id: 'cam', label: 'camera module', hue: 'violet', x: 20, y: 55, w: 180, h: 70 },
      { id: 'det', label: 'YOLOv8 detection', hue: 'blue', x: 270, y: 35, w: 230, h: 110, parts: [{ id: 'boxes', label: 'boxes + classes' }, { id: 'track', label: 'tracking' }] },
      { id: 'score', label: 'EchoScore', hue: 'green', x: 570, y: 20, w: 240, h: 230, dir: 'col', parts: [{ id: 'fars', label: 'NHTSA FARS accidents' }, { id: 'tcdi', label: 'NYSDOT device inventory' }, { id: 'w', label: 'danger weight per object' }], note: 'frequency × severity of pedestrian accidents', noteAt: 'below' },
      { id: 'path', label: 'safest-path search', hue: 'gold', x: 860, y: 80, w: 120, h: 110 },
      { id: 'tap', label: 'tap button + mic', hue: 'violet', x: 20, y: 300, w: 180, h: 70 },
      { id: 'cloud', label: 'cloud Q&A', hue: 'teal', x: 270, y: 285, w: 260, h: 100, parts: [{ id: 'asr', label: 'speech → text' }, { id: 'vqa', label: 'answer about scene' }] },
      { id: 'out', label: 'bone-conduction speaker', hue: 'red', x: 640, y: 330, w: 240, h: 70, note: 'ears stay open to the street', noteAt: 'below' },
    ],
    edges: [
      ['cam', 'det', 'frames'], ['det', 'score', 'objects'], ['score', 'path', 'weights'], ['path', 'out', 'passive alerts'],
      ['tap', 'cloud', 'question'], ['cam', 'cloud', 'frame'], ['asr', 'vqa'], ['cloud', 'out', 'spoken answer'],
    ],
  },

  // draft
  inpho: {
    w: 1000, h: 500,
    nodes: [
      { id: 'sep', label: 'SEP entries', hue: 'red', x: 20, y: 20, w: 220, h: 70 },
      { id: 'ingest', label: 'ingestor', hue: 'blue', x: 20, y: 150, w: 260, h: 100, parts: [{ id: 'crawl', label: 'crawl + diff' }, { id: 'clean', label: 'clean + tokenize' }], note: 'syncs new and revised entries', noteAt: 'below' },
      { id: 'models', label: 'models', hue: 'gold', x: 350, y: 20, w: 300, h: 110, parts: [{ id: 'lda', label: 'topic models' }, { id: 'ner', label: 'concept linking' }, { id: 'emb', label: 'embeddings' }] },
      { id: 'kb', label: 'knowledge base', hue: 'green', x: 350, y: 190, w: 300, h: 150, parts: [{ id: 'onto', label: 'ontology graph', fields: ['idea', 'thinker', 'relation'] }, { id: 'vec', label: 'vectors', fields: ['entry_id', 'embedding'] }] },
      { id: 'study', label: 'judgment study', hue: 'teal', x: 350, y: 390, w: 300, h: 90, parts: [{ id: 'hj', label: 'expert judgments' }, { id: 'mj', label: 'model judgments' }], note: 'AI vs human judgment, for P&D Journal', noteAt: 'right' },
      { id: 'api', label: 'InPhO API', hue: 'violet', x: 730, y: 20, w: 250, h: 100, parts: [{ id: 'rel', label: 'related entries' }, { id: 'search', label: 'concept search' }] },
      { id: 'readers', label: 'SEP pages, 300k weekly readers', hue: 'red', x: 730, y: 200, w: 250, h: 70 },
    ],
    edges: [
      ['sep', 'crawl'], ['crawl', 'clean'], ['ingest', 'models', 'text'], ['lda', 'onto'], ['ner', 'onto'], ['emb', 'vec'],
      ['kb', 'api', 'graph + vectors'], ['rel', 'readers', 'widgets'], ['hj', 'onto', 'gold labels'], ['vec', 'mj', 'similarity'],
    ],
  },

  // draft
  csi: {
    w: 1000, h: 480,
    nodes: [
      { id: 'tss', label: 'telemetry server', hue: 'violet', x: 20, y: 90, w: 290, h: 100, parts: [{ id: 'o2', label: 'suit O₂ + vitals' }, { id: 'pos', label: 'position / IMU' }], note: 'live mission data stream', noteAt: 'below' },
      { id: 'planner', label: 'route planner', hue: 'green', x: 380, y: 90, w: 300, h: 100, parts: [{ id: 'o2f', label: 'ML O₂ forecast' }, { id: 'cost', label: 'cost: slope + O₂' }, { id: 'astar', label: 'A* search' }] },
      { id: 'terrain', label: 'terrain', hue: 'teal', x: 380, y: 290, w: 300, h: 100, parts: [{ id: 'dem', label: 'elevation map' }, { id: 'haz', label: 'hazards' }] },
      { id: 'app', label: 'Unity AR app', hue: 'blue', x: 750, y: 60, w: 230, h: 230, dir: 'col', parts: [{ id: 'hud', label: 'HUD + vitals' }, { id: 'way', label: 'waypoint path' }, { id: 'alert', label: 'O₂ alerts' }] },
      { id: 'headset', label: 'AR headset', hue: 'red', x: 750, y: 350, w: 230, h: 80, note: 'voice + gesture input', noteAt: 'below' },
    ],
    edges: [
      ['tss', 'planner', 'O₂ + position'], ['o2f', 'cost'], ['cost', 'astar'], ['dem', 'cost'], ['haz', 'cost'],
      ['astar', 'way', 'route'], ['tss', 'app', 'vitals + low-O₂ alerts', -220], ['app', 'headset'], ['headset', 'planner', 'reroute'],
    ],
  },

  // draft
  'gpt-plus': {
    w: 1000, h: 470,
    nodes: [
      { id: 'kids', label: 'students (2,000)', hue: 'violet', x: 20, y: 40, w: 220, h: 70 },
      { id: 'web', label: 'web app', hue: 'blue', x: 20, y: 170, w: 240, h: 110, parts: [{ id: 'reader', label: 'story reader' }, { id: 'chat', label: 'ask the story' }] },
      { id: 'api', label: 'backend API', hue: 'gold', x: 340, y: 170, w: 270, h: 110, parts: [{ id: 'auth', label: 'class login' }, { id: 'sess', label: 'sessions' }, { id: 'rate', label: 'rate limits' }] },
      { id: 'engine', label: 'story engine', hue: 'green', x: 690, y: 20, w: 290, h: 230, dir: 'col', parts: [{ id: 'tmpl', label: 'grade-level prompt templates' }, { id: 'llm', label: 'LLM (GPT)' }, { id: 'safe', label: 'kid-safety filter' }] },
      { id: 'db', label: 'database', hue: 'teal', x: 340, y: 340, w: 340, h: 110, parts: [{ id: 'cls', label: 'classes', fields: ['teacher', 'grade'] }, { id: 'stories', label: 'stories', fields: ['text', 'level'] }, { id: 'prog', label: 'progress', fields: ['student', 'read'] }] },
      { id: 'teacher', label: 'teacher dashboard', hue: 'red', x: 760, y: 340, w: 220, h: 70 },
    ],
    edges: [
      ['kids', 'web'], ['web', 'api'], ['api', 'tmpl', 'request'], ['tmpl', 'llm'], ['llm', 'safe'], ['safe', 'api', 'story', 50],
      ['api', 'db'], ['db', 'teacher', 'progress'], ['teacher', 'api', 'assign', -60],
    ],
  },

  // draft
  'double-pendulums': {
    w: 1000, h: 400,
    nodes: [
      { id: 'ui', label: 'Next.js app', hue: 'blue', x: 20, y: 20, w: 280, h: 110, parts: [{ id: 'controls', label: 'controls (θ, m, l)' }, { id: 'view', label: 'canvas view' }] },
      { id: 'worker', label: 'simulation (web worker)', hue: 'green', x: 380, y: 20, w: 300, h: 210, dir: 'col', parts: [{ id: 'grid', label: 'grid of nearby starts' }, { id: 'eom', label: 'equations of motion' }, { id: 'rk4', label: 'RK4 integrator' }] },
      { id: 'map', label: 'butterfly map', hue: 'gold', x: 760, y: 20, w: 220, h: 150, dir: 'col', parts: [{ id: 'flip', label: 'time to first flip' }, { id: 'color', label: '→ colour' }] },
      { id: 'render', label: 'renderer', hue: 'violet', x: 380, y: 290, w: 300, h: 90, parts: [{ id: 'trails', label: 'pendulum trails' }, { id: 'heat', label: 'divergence image' }] },
      { id: 'host', label: 'Vercel', hue: 'red', x: 20, y: 300, w: 200, h: 70 },
    ],
    edges: [
      ['ui', 'grid', 'start angles'], ['grid', 'eom'], ['eom', 'rk4'], ['rk4', 'flip', 'states'], ['flip', 'color'], ['color', 'heat', '', 40],
      ['rk4', 'trails', '', -30], ['render', 'view', 'frames'], ['host', 'ui', 'serves'],
    ],
  },

  // draft
  cutc: {
    w: 1000, h: 470,
    nodes: [
      { id: 'teams', label: 'competitor teams', hue: 'violet', x: 20, y: 30, w: 200, h: 130, dir: 'col', parts: [{ id: 'bots', label: 'algo bots' }, { id: 'gui', label: 'manual UI' }] },
      { id: 'gw', label: 'order gateway', hue: 'blue', x: 290, y: 30, w: 260, h: 110, parts: [{ id: 'authg', label: 'auth' }, { id: 'lim', label: 'risk limits' }, { id: 'ws', label: 'WebSocket' }] },
      { id: 'eng', label: 'matching engine', hue: 'green', x: 620, y: 30, w: 360, h: 110, parts: [{ id: 'book', label: 'order books' }, { id: 'match', label: 'price-time matching' }] },
      { id: 'sim', label: 'market simulator', hue: 'gold', x: 620, y: 220, w: 360, h: 100, parts: [{ id: 'news', label: 'news events' }, { id: 'mm', label: 'market-maker bots' }] },
      { id: 'feed', label: 'market data feed', hue: 'teal', x: 290, y: 220, w: 260, h: 70 },
      { id: 'score', label: 'scoring', hue: 'orange', x: 290, y: 340, w: 260, h: 100, parts: [{ id: 'posn', label: 'positions' }, { id: 'pnl', label: 'PnL' }] },
      { id: 'board', label: 'live leaderboard', hue: 'red', x: 20, y: 360, w: 200, h: 70 },
      { id: 'log', label: 'trade log (Postgres)', hue: 'violet', x: 620, y: 370, w: 360, h: 70 },
    ],
    edges: [
      ['teams', 'gw', 'orders'], ['gw', 'eng'], ['match', 'feed', 'quotes + fills'], ['feed', 'teams', 'ticks', 30],
      ['news', 'mm'], ['mm', 'book'], ['eng', 'log', '', 70], ['feed', 'score', 'fills'], ['score', 'board'],
    ],
  },
};

// draft tools for the works that had none or one, by the same guesswork (2026-12-03); Brown's and
// EchoLens's lists in work.ts come from their sources
export const tools: Record<string, string[]> = {
  inpho: ['Python', 'scikit-learn', 'gensim', 'sentence embeddings', 'spaCy', 'PostgreSQL', 'Flask', 'REST APIs', 'evaluation design'],
  csi: ['Unity', 'C#', 'MRTK', 'AR HUD design', 'A* search', 'Python', 'PyTorch', 'WebSockets', 'terrain elevation data'],
  stanford: ['propositional logic', 'first-order logic', 'proof writing', 'LaTeX', 'problem design'],
  'gpt-plus': ['Python', 'OpenAI API', 'prompt engineering', 'content moderation', 'React', 'Node.js', 'Firebase'],
  'double-pendulums': ['Next.js', 'React', 'TypeScript', 'Web Workers', 'Canvas 2D', 'RK4 integration', 'Lagrangian mechanics', 'Vercel'],
  cutc: ['Python', 'C++', 'WebSockets', 'Redis', 'PostgreSQL', 'Docker', 'order-book matching', 'market simulation'],
  acsl: ['C++', 'boolean algebra', 'graph theory', 'bit-string flicking', 'prefix / infix / postfix', 'digital electronics', 'data structures'],
  'logic-olympiad': ['propositional logic', 'first-order logic', 'truth tables', 'proofs', 'logic puzzles'],
};
