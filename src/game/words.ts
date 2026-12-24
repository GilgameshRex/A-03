import type { DrillFocus } from './types';

// Curated English words with strong letter variety and clean spelling
export const WORD_TIERS: ReadonlyArray<ReadonlyArray<string>> = [
  // Tier 1: Short, breezy 3-4 letter words
  [
    'air', 'bay', 'bell', 'bird', 'boat', 'book', 'calm', 'cape', 'card', 'cart',
    'city', 'clay', 'clip', 'coat', 'code', 'coin', 'cool', 'cork', 'crew', 'dawn',
    'deck', 'desk', 'dial', 'dock', 'dome', 'door', 'dove', 'drop', 'drum', 'dusk',
    'dust', 'east', 'echo', 'edge', 'fact', 'fair', 'farm', 'fast', 'fern', 'file',
    'film', 'fine', 'fire', 'flag', 'flap', 'flat', 'flow', 'foam', 'fold', 'folk',
    'font', 'form', 'fort', 'fuel', 'gale', 'gate', 'gear', 'gift', 'glow', 'gold',
    'grid', 'grip', 'gull', 'gust', 'half', 'hall', 'hand', 'harp', 'hawk', 'haze',
    'helm', 'herb', 'hero', 'hill', 'hint', 'home', 'hook', 'horn', 'hour', 'hull',
    'icon', 'idea', 'inch', 'ink', 'iron', 'isle', 'item', 'jazz', 'join', 'jump',
    'keel', 'keep', 'key', 'kind', 'kite', 'knot', 'lake', 'lamp', 'land', 'lane',
    'lark', 'leaf', 'lens', 'lift', 'line', 'link', 'list', 'lock', 'loft', 'loom',
    'loop', 'mail', 'main', 'map', 'mark', 'mast', 'mile', 'mill', 'mind', 'mint',
    'mist', 'moon', 'moss', 'move', 'name', 'navy', 'near', 'nest', 'news', 'next',
    'node', 'noon', 'note', 'oak', 'oar', 'open', 'oval', 'pack', 'page', 'palm',
    'park', 'part', 'pass', 'path', 'peak', 'pear', 'pen', 'pier', 'pine', 'plan',
    'play', 'plot', 'plum', 'poem', 'port', 'post', 'quay', 'rain', 'ramp', 'ray',
    'read', 'reed', 'reef', 'rest', 'rice', 'ring', 'road', 'rock', 'roof', 'room',
    'rope', 'rose', 'sail', 'salt', 'sand', 'seal', 'seat', 'seed', 'ship', 'shop',
    'sign', 'silk', 'sky', 'slip', 'snow', 'soap', 'song', 'span', 'star', 'stem',
    'step', 'sun', 'surf', 'swan', 'tail', 'tale', 'tape', 'task', 'tea', 'tent',
    'text', 'tide', 'tile', 'time', 'tin', 'tone', 'tool', 'town', 'tray', 'tree',
    'trim', 'true', 'tune', 'type', 'vane', 'vast', 'view', 'vine', 'void', 'walk',
    'wall', 'warm', 'wave', 'west', 'wick', 'wind', 'wing', 'wire', 'wish', 'wood',
    'word', 'work', 'wrap', 'yarn', 'yard', 'zeal', 'zero', 'zinc', 'zone', 'zoom',
  ],
  // Tier 2: Crisp 5-6 letter everyday & aviation words
  [
    'amber', 'anchor', 'angle', 'apple', 'apron', 'arch', 'arrow', 'atlas', 'badge',
    'baker', 'barge', 'basin', 'beach', 'beacon', 'bench', 'birch', 'blade', 'blank',
    'blend', 'bloom', 'board', 'brass', 'bread', 'breeze', 'bridge', 'bright', 'brine',
    'brook', 'brush', 'cabin', 'cable', 'canal', 'candle', 'canoe', 'cargo', 'cedar',
    'chain', 'chalk', 'chart', 'chime', 'chord', 'cliff', 'clock', 'cloud', 'clover',
    'coast', 'comet', 'coral', 'craft', 'crane', 'crate', 'creek', 'crest', 'crisp',
    'crown', 'curve', 'daisy', 'delta', 'depot', 'draft', 'dream', 'drift', 'eagle',
    'ember', 'entry', 'epoch', 'fable', 'ferry', 'field', 'flame', 'flare', 'fleet',
    'float', 'flora', 'flute', 'forge', 'frame', 'fresh', 'frost', 'fruit', 'garden',
    'gauge', 'glade', 'glass', 'gleam', 'glide', 'globe', 'glyph', 'grain', 'grape',
    'green', 'grove', 'guide', 'harbor', 'haven', 'hazel', 'heart', 'hedge', 'heron',
    'hinge', 'honey', 'house', 'image', 'index', 'inlet', 'ivory', 'jewel', 'jolly',
    'joint', 'kayak', 'linen', 'lodge', 'maple', 'march', 'marsh', 'medal', 'melon',
    'merit', 'metal', 'meter', 'model', 'morse', 'motif', 'mount', 'music', 'naval',
    'niche', 'north', 'novel', 'oasis', 'ocean', 'olive', 'orbit', 'organ', 'outer',
    'paint', 'panel', 'paper', 'patch', 'pearl', 'pedal', 'penny', 'petal', 'pilot',
    'pivot', 'plaza', 'plume', 'point', 'porch', 'press', 'print', 'prism', 'pulse',
    'quail', 'quartz', 'quest', 'quick', 'quiet', 'quill', 'quilt', 'radar', 'radio',
    'rally', 'range', 'rapid', 'raven', 'reach', 'relay', 'ridge', 'river', 'robin',
    'route', 'rower', 'ruler', 'scale', 'scarf', 'scent', 'scope', 'score', 'scout',
    'sheet', 'shelf', 'shell', 'shine', 'shore', 'signal', 'silver', 'slate', 'sleep',
    'slope', 'smart', 'smile', 'smoke', 'solar', 'solid', 'sound', 'south', 'space',
    'spark', 'spell', 'spice', 'spire', 'spoke', 'spool', 'spray', 'spring', 'spruce',
    'stack', 'stage', 'stamp', 'stand', 'steam', 'steel', 'steep', 'steer', 'stern',
    'stone', 'store', 'storm', 'story', 'stove', 'strap', 'straw', 'strip', 'sugar',
    'suite', 'sunny', 'surge', 'swift', 'swing', 'table', 'tempo', 'theme', 'thorn',
    'thread', 'throw', 'thumb', 'timber', 'toast', 'token', 'topaz', 'torch', 'tower',
    'trace', 'track', 'trade', 'trail', 'train', 'travel', 'trend', 'trial', 'tropic',
    'trout', 'trunk', 'trust', 'tulip', 'tuner', 'turbo', 'twist', 'union', 'upper',
    'urban', 'valley', 'valve', 'vault', 'verge', 'verse', 'vessel', 'vista', 'vivid',
    'vocal', 'voice', 'voyage', 'wagon', 'watch', 'water', 'weave', 'whale', 'wheat',
    'wheel', 'wharf', 'width', 'willow', 'winter', 'world', 'worth', 'yacht', 'youth',
  ],
  // Tier 3: Longer 7-9 letter craft & voyage words
  [
    'airmail', 'airship', 'artisan', 'balloon', 'bearing', 'bellows', 'blossom',
    'bouquet', 'breadth', 'breezeway', 'brigade', 'builder', 'buoyant', 'cabinet',
    'caliber', 'canopy', 'captain', 'caravan', 'carrier', 'cascade', 'catalog',
    'channel', 'chapter', 'charter', 'chimney', 'chronic', 'circuit', 'citadel',
    'clarion', 'classic', 'coastal', 'compass', 'courier', 'cottage', 'crimson',
    'current', 'cushion', 'cyclone', 'daybreak', 'diagram', 'diamond', 'dispatch',
    'drafting', 'driftwood', 'eastern', 'eclipse', 'emerald', 'envelope', 'evening',
    'feather', 'festival', 'filament', 'flagship', 'floating', 'forecast', 'fountain',
    'freight', 'gallery', 'garland', 'gateway', 'glacier', 'gondola', 'granite',
    'gravity', 'griffin', 'halyard', 'harmony', 'harvest', 'heading', 'horizon',
    'impulse', 'inkwell', 'journal', 'journey', 'juncture', 'keyring', 'kingdom',
    'lantern', 'latitude', 'leading', 'leather', 'library', 'lighter', 'lofting',
    'lookout', 'mailbox', 'mariner', 'meadows', 'measure', 'melody', 'mercury',
    'message', 'midday', 'monarch', 'monsoon', 'morning', 'network', 'nightly',
    'notepad', 'numeral', 'outlook', 'outpost', 'overcast', 'package', 'painter',
    'paradox', 'passage', 'pattern', 'pelican', 'pendulum', 'pennant', 'picture',
    'pilgrim', 'pioneer', 'platform', 'postcard', 'printer', 'promise', 'quarter',
    'quietly', 'radiant', 'railway', 'reading', 'rebound', 'receipt', 'redwood',
    'reflect', 'regatta', 'republic', 'reserve', 'restore', 'rigging', 'rooftop',
    'saffron', 'sailing', 'salvage', 'sandbox', 'scholar', 'schooner', 'seagull',
    'seaside', 'sending', 'service', 'shelter', 'shimmer', 'shipyard', 'shuttle',
    'skylight', 'skyline', 'skylark', 'slipway', 'solstice', 'speaker', 'spindle',
    'spyglass', 'station', 'steamer', 'steeple', 'storage', 'sunbeam', 'sunrise',
    'surface', 'swallow', 'tactile', 'tangent', 'tapestry', 'teacup', 'telegram',
    'terrace', 'textile', 'thermal', 'thimble', 'thistle', 'thunder', 'tinsmith',
    'toolbar', 'torrent', 'tractor', 'transit', 'traveler', 'trestle', 'tribute',
    'trumpet', 'turning', 'twilight', 'typeface', 'updraft', 'venture', 'veranda',
    'vibrant', 'village', 'vintage', 'voyager', 'weather', 'western', 'whisper',
    'windmill', 'winding', 'workshop', 'written', 'zephyr',
  ],
  // Tier 4: Heavy Zeppelin words (9-12 letters)
  [
    'adventure', 'afternoon', 'almanac', 'anchorage', 'astrolabe', 'atmosphere',
    'barometer', 'blacksmith', 'bookmark', 'breakwater', 'cartograph', 'chronicle',
    'clearwater', 'cloudburst', 'clockwork', 'coastline', 'correspond', 'crosswind',
    'craftsman', 'daylight', 'departure', 'direction', 'discovery', 'dispatch',
    'driftwood', 'expedition', 'fairweather', 'ferryboat', 'flagstone', 'footbridge',
    'fountainhead', 'freelance', 'goldenrod', 'greenhouse', 'guidepost', 'handcraft',
    'headlight', 'heliograph', 'highland', 'homestead', 'hourglass', 'illuminant',
    'instrument', 'interlude', 'keystroke', 'landmark', 'lettering', 'lighthouse',
    'longitude', 'mainstay', 'manuscript', 'meadowlark', 'messenger', 'midstream',
    'moonlight', 'navigation', 'newsletter', 'northstar', 'notebook', 'observatory',
    'paperback', 'parchment', 'pathfinder', 'peninsula', 'pilgrimage', 'postmark',
    'precision', 'propeller', 'quarterdeck', 'quickstep', 'rainstorm', 'reflection',
    'riverbank', 'roundhouse', 'sailcloth', 'sandstone', 'scaffolding', 'seamanship',
    'semaphore', 'shoemaker', 'shoreline', 'signboard', 'silversmith', 'songwriter',
    'springtime', 'starlight', 'steamship', 'storyteller', 'streamline', 'sunflower',
    'switchyard', 'tableland', 'telegraph', 'telescope', 'timepiece', 'tradewind',
    'turntable', 'typewriter', 'undertone', 'velodrome', 'watchmaker', 'watercolor',
    'wavelength', 'weathervane', 'whirlwind', 'wildflower', 'windshield', 'woodcraft',
  ],
];

// Focused drill sets for keyboard rows
export const DRILL_WORDS: Record<Exclude<DrillFocus, 'mixed' | 'weak'>, ReadonlyArray<string>> = {
  // Home row: A S D F G H J K L
  home: [
    'ask', 'all', 'add', 'ash', 'dad', 'fad', 'gal', 'gas', 'had', 'jag', 'lad',
    'lag', 'las', 'sad', 'sag', 'dash', 'fall', 'flag', 'glad', 'half', 'hall',
    'hash', 'jade', 'lads', 'lash', 'sash', 'shad', 'slag', 'alfalfa', 'flash',
    'flask', 'glass', 'shall', 'salad', 'stalk', 'fads', 'gals', 'dads', 'asks',
    'gash', 'jags', 'lakh', 'gaff', 'kale', 'lake', 'deal', 'held', 'lead', 'safe',
  ],
  // Top row focus: Q W E R T Y U I O P (blended with light vowels/consonants for natural words)
  top: [
    'top', 'pot', 'row', 'tow', 'wet', 'pet', 'try', 'you', 'our', 'out', 'put',
    'port', 'pour', 'poet', 'prop', 'pure', 'quip', 'quit', 'rope', 'root', 'riot',
    'tier', 'tire', 'tore', 'tour', 'tree', 'trim', 'trip', 'true', 'type', 'wore',
    'wire', 'write', 'power', 'quiet', 'route', 'tower', 'troop', 'upper', 'worry',
    'equip', 'outer', 'party', 'print', 'query', 'reply', 'story', 'strip', 'prior',
  ],
  // Bottom row focus: Z X C V B N M
  bottom: [
    'box', 'cab', 'can', 'cob', 'fax', 'fox', 'mix', 'mob', 'nab', 'van', 'wax',
    'zen', 'zip', 'back', 'band', 'bank', 'beam', 'bend', 'bomb', 'calm', 'camp',
    'cave', 'comb', 'exam', 'flex', 'jazz', 'maze', 'menu', 'mind', 'move', 'next',
    'numb', 'oven', 'text', 'vain', 'verb', 'zinc', 'zone', 'zoom', 'cabin', 'climb',
    'comic', 'crown', 'index', 'maxim', 'novel', 'vixen', 'woven', 'bravo', 'civic',
  ],
};

export const KEYBOARD_ROWS: ReadonlyArray<ReadonlyArray<string>> = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

export type FingerCode = 'L5' | 'L4' | 'L3' | 'L2' | 'R2' | 'R3' | 'R4' | 'R5';

export const FINGER_LABELS: Record<FingerCode, string> = {
  L5: '左小指',
  L4: '左無名指',
  L3: '左中指',
  L2: '左食指',
  R2: '右食指',
  R3: '右中指',
  R4: '右無名指',
  R5: '右小指',
};

export const KEY_TO_FINGER: Record<string, FingerCode> = {
  Q: 'L5', A: 'L5', Z: 'L5',
  W: 'L4', S: 'L4', X: 'L4',
  E: 'L3', D: 'L3', C: 'L3',
  R: 'L2', F: 'L2', V: 'L2', T: 'L2', G: 'L2', B: 'L2',
  Y: 'R2', H: 'R2', N: 'R2', U: 'R2', J: 'R2', M: 'R2',
  I: 'R3', K: 'R3',
  O: 'R4', L: 'R4',
  P: 'R5',
};

export const FINGER_ACCENT: Record<FingerCode, string> = {
  L5: '#b8423a',
  L4: '#c8732a',
  L3: '#c89b2a',
  L2: '#2d7a5f',
  R2: '#256b80',
  R3: '#3c5a8f',
  R4: '#6e508b',
  R5: '#9d486e',
};

export function pickWord(options: {
  tier: number;
  usedFirstLetters: Set<string>;
  recentWords: Set<string>;
  drillFocus?: DrillFocus;
  weakKeys?: string[];
}): string {
  const { tier, usedFirstLetters, recentWords, drillFocus, weakKeys } = options;

  let pool: string[] = [];

  if (drillFocus === 'home' || drillFocus === 'top' || drillFocus === 'bottom') {
    pool = [...DRILL_WORDS[drillFocus]];
  } else if (drillFocus === 'weak' && weakKeys && weakKeys.length > 0) {
    const targets = new Set(weakKeys.map((k) => k.toLowerCase()));
    const combined = [...WORD_TIERS[0], ...WORD_TIERS[1], ...WORD_TIERS[2]];
    const matching = combined.filter((w) => {
      for (const ch of w) {
        if (targets.has(ch)) return true;
      }
      return false;
    });
    // Prefer words containing more weak keys or starting with a weak key
    const prioritized = matching.filter((w) => targets.has(w[0]));
    pool = prioritized.length >= 12 ? [...prioritized, ...matching.slice(0, 60)] : matching;
    if (pool.length === 0) {
      pool = [...WORD_TIERS[0], ...WORD_TIERS[1]];
    }
  } else {
    const safeTier = Math.max(0, Math.min(WORD_TIERS.length - 1, tier));
    pool = [...WORD_TIERS[safeTier]];
  }

  // First pass: prefer unique starting letter and not recently spawned
  const freshUnique = pool.filter(
    (w) => !usedFirstLetters.has(w[0].toLowerCase()) && !recentWords.has(w),
  );
  if (freshUnique.length > 0) {
    return freshUnique[Math.floor(Math.random() * freshUnique.length)];
  }

  // Second pass: unique starting letter even if recently used
  const uniqueStart = pool.filter((w) => !usedFirstLetters.has(w[0].toLowerCase()));
  if (uniqueStart.length > 0) {
    return uniqueStart[Math.floor(Math.random() * uniqueStart.length)];
  }

  // Fallback
  const fresh = pool.filter((w) => !recentWords.has(w));
  const finalPool = fresh.length > 0 ? fresh : pool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}
