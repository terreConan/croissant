// Where each clay sits in the sky (percent of the screen) and the constellations that join them.
// wide: landscape screens; tall: phones. s scales the planet. The top right is the moon's.
export type Spot = { x: number; y: number; s?: number };
type Place = { wide: Spot; tall: Spot };

export const spots: Record<string, Place> = {
  // Columbia's: the school, its space initiative, its trading competition
  columbia:           { wide: { x: 37, y: 22, s: 1.2 }, tall: { x: 50, y: 31, s: 1.1 } },
  csi:                { wide: { x: 52, y: 31 },         tall: { x: 74, y: 38 } },
  cutc:               { wide: { x: 23, y: 36 },         tall: { x: 20, y: 38 } },
  // research
  inpho:              { wide: { x: 11, y: 62 },         tall: { x: 17, y: 55 } },
  brown:              { wide: { x: 24, y: 77 },         tall: { x: 36, y: 63 } },
  // logic
  stanford:           { wide: { x: 43, y: 56 },         tall: { x: 64, y: 52 } },
  'logic-olympiad':   { wide: { x: 56, y: 68 },         tall: { x: 78, y: 61 } },
  acsl:               { wide: { x: 43, y: 83 },         tall: { x: 64, y: 70 } },
  // things built
  'gpt-plus':         { wide: { x: 72, y: 50 },         tall: { x: 18, y: 79 } },
  conrad:             { wide: { x: 87, y: 63 },         tall: { x: 44, y: 86 } },
  'double-pendulums': { wide: { x: 73, y: 80 },         tall: { x: 70, y: 82 } },
};

// small gold stars that finish each figure (a kite, a dipper, two diamonds)
export const stars: Record<string, Place> = {
  s1: { wide: { x: 45, y: 42 }, tall: { x: 47, y: 46 } },
  s2: { wide: { x: 14, y: 90 }, tall: { x: 8, y: 67 } },
  s3: { wide: { x: 33, y: 69 }, tall: { x: 52, y: 61 } },
  s4: { wide: { x: 63, y: 65 }, tall: { x: 44, y: 75 } },
};

export const constellations: [string, string][][] = [
  [['cutc', 'columbia'], ['columbia', 'csi'], ['csi', 's1'], ['s1', 'cutc']],
  [['inpho', 'brown'], ['brown', 's2']],
  [['stanford', 'logic-olympiad'], ['logic-olympiad', 'acsl'], ['acsl', 's3'], ['s3', 'stanford']],
  [['gpt-plus', 'conrad'], ['conrad', 'double-pendulums'], ['double-pendulums', 's4'], ['s4', 'gpt-plus']],
];
