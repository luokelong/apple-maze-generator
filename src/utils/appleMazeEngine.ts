import type { MazeDifficulty } from '../types/print';

export interface Point2D {
  x: number;
  y: number;
}

export interface AppleGeometryConfig {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface DifficultySpec {
  id: MazeDifficulty;
  label: string;
  ageHint: string;
  rings: number;
  coreFrac: number;
  sectorsPerRing: number[];
  exitSector: number;
  minSolutionLength: number;
  wallStrokeWidth: number;
  solutionStrokeWidth: number;
}

export const DIFFICULTY_SPECS: Record<MazeDifficulty, DifficultySpec> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    ageHint: '4 rings · Ages 4–6',
    rings: 4,
    coreFrac: 0.29,
    sectorsPerRing: [8, 8, 16, 16],
    exitSector: 1,
    minSolutionLength: 13,
    wallStrokeWidth: 1.5,
    solutionStrokeWidth: 3.4,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    ageHint: '6 rings · Ages 6–8',
    rings: 6,
    coreFrac: 0.25,
    sectorsPerRing: [8, 16, 16, 16, 32, 32],
    exitSector: 2,
    minSolutionLength: 26,
    wallStrokeWidth: 1.3,
    solutionStrokeWidth: 2.8,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    ageHint: '8 rings · Ages 8+',
    rings: 8,
    coreFrac: 0.22,
    sectorsPerRing: [8, 16, 16, 16, 32, 32, 32, 32],
    exitSector: 2,
    minSolutionLength: 42,
    wallStrokeWidth: 1.15,
    solutionStrokeWidth: 2.3,
  },
};

export interface GeneratedAppleMaze {
  seed: number;
  difficulty: MazeDifficulty;
  outerFillPath: string;
  outerStrokePath: string;
  mazeWallPaths: string[];
  solutionPath: string;
  solutionStartPoint: Point2D;
  solutionEndPoint: Point2D;
  entryPoint: Point2D;
  entryAngleRad: number;
  exitPoint: Point2D;
  exitOutwardUnit: Point2D;
  topCleftPoint: Point2D;
  bottomLowestY: number;
  coreWidth: number;
  coreHeight: number;
  wallStrokeWidth: number;
  solutionStrokeWidth: number;
  solutionCellCount: number;
}

const TWO_PI = Math.PI * 2;

function normalizeAngle(theta: number): number {
  let t = theta % TWO_PI;
  if (t < 0) t += TWO_PI;
  return t;
}

function shortestAngleDiff(a: number, b: number): number {
  let diff = normalizeAngle(a - b);
  if (diff > Math.PI) diff -= TWO_PI;
  return diff;
}

/**
 * Deterministic Mulberry32 PRNG for reproducible offline maze generation.
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Smooth parametric apple radius profile.
 * t = 0 is top stem cleft (12 o'clock), increasing clockwise.
 */
export function appleRadiusFactor(t: number): number {
  const dTop = shortestAngleDiff(t, 0);
  const dBot = shortestAngleDiff(t, Math.PI);
  const topDent = Math.exp(-Math.pow(dTop / 0.42, 2));
  const botDent = Math.exp(-Math.pow(dBot / 0.42, 2));
  const upperFullness = 1 + 0.08 * Math.cos(t);
  return upperFullness * (1 - 0.30 * topDent - 0.22 * botDent);
}

/**
 * Evaluates a point on the concentric apple silhouette at clockwise angle `t`
 * (0 = top cleft) and radial scale `scale` (1.0 = outer apple peel).
 */
export function applePoint(
  t: number,
  scale: number,
  geom: AppleGeometryConfig
): Point2D {
  const r = appleRadiusFactor(t) * scale;
  return {
    x: geom.cx + geom.rx * r * Math.sin(t),
    y: geom.cy - geom.ry * r * Math.cos(t),
  };
}

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

function pointsToPath(points: Point2D[], close = false): string {
  if (points.length === 0) return '';
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
  for (let i = 1; i < points.length; i += 1) {
    d += ` L ${fmt(points[i].x)} ${fmt(points[i].y)}`;
  }
  if (close) {
    d += ' Z';
  }
  return d;
}

function sampleAppleArc(
  startT: number,
  endT: number,
  scale: number,
  geom: AppleGeometryConfig,
  stepRad = 0.045
): Point2D[] {
  const span = endT - startT;
  const steps = Math.max(2, Math.ceil(Math.abs(span) / stepRad));
  const pts: Point2D[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = startT + (span * i) / steps;
    pts.push(applePoint(t, scale, geom));
  }
  return pts;
}

interface CellNode {
  r: number;
  s: number;
}

interface MazeGraphResult {
  hasInnerWall: boolean[][];
  hasCwWall: boolean[][];
  entrySector: number;
  solutionCells: CellNode[];
}

function buildMazeGraph(
  spec: DifficultySpec,
  attemptSeed: number
): MazeGraphResult {
  const rng = createRng(attemptSeed);
  const { rings, sectorsPerRing, exitSector } = spec;

  const hasInnerWall: boolean[][] = sectorsPerRing.map((count) =>
    Array.from({ length: count }, () => true)
  );
  const hasCwWall: boolean[][] = sectorsPerRing.map((count) =>
    Array.from({ length: count }, () => true)
  );
  const visited: boolean[][] = sectorsPerRing.map((count) =>
    Array.from({ length: count }, () => false)
  );

  // Entry sector on left side of central worm chamber (5 = lower-left, 6 = upper-left)
  const entrySector = rng() < 0.5 ? 6 : 5;
  hasInnerWall[0][entrySector] = false;

  const getNeighbors = (r: number, s: number): Array<{ r: number; s: number; kind: 'same' | 'radial' }> => {
    const count = sectorsPerRing[r];
    const neighbors: Array<{ r: number; s: number; kind: 'same' | 'radial' }> = [
      { r, s: (s + 1) % count, kind: 'same' },
      { r, s: (s - 1 + count) % count, kind: 'same' },
    ];

    if (r > 0) {
      const innerCount = sectorsPerRing[r - 1];
      const innerS = innerCount === count ? s : Math.floor(s / 2);
      neighbors.push({ r: r - 1, s: innerS, kind: 'radial' });
    }

    if (r < rings - 1) {
      const outerCount = sectorsPerRing[r + 1];
      if (outerCount === count) {
        neighbors.push({ r: r + 1, s, kind: 'radial' });
      } else {
        neighbors.push({ r: r + 1, s: s * 2, kind: 'radial' });
        neighbors.push({ r: r + 1, s: s * 2 + 1, kind: 'radial' });
      }
    }

    return neighbors;
  };

  const removeWallBetween = (a: CellNode, b: CellNode) => {
    if (a.r === b.r) {
      const count = sectorsPerRing[a.r];
      if ((a.s + 1) % count === b.s) {
        hasCwWall[a.r][a.s] = false;
      } else {
        hasCwWall[b.r][b.s] = false;
      }
      return;
    }

    if (b.r === a.r + 1) {
      hasInnerWall[b.r][b.s] = false;
    } else if (a.r === b.r + 1) {
      hasInnerWall[a.r][a.s] = false;
    }
  };

  // Randomized Depth-First Search with gentle concentric-ring preference
  // for the signature sweeping apple-ring corridors.
  const stack: CellNode[] = [{ r: 0, s: entrySector }];
  visited[0][entrySector] = true;

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const candidates = getNeighbors(current.r, current.s).filter(
      (n) => !visited[n.r][n.s]
    );

    if (candidates.length === 0) {
      stack.pop();
      continue;
    }

    // Weight same-ring steps slightly higher so paths swirl organically around the apple
    const weights = candidates.map((c) => (c.kind === 'same' ? 1.55 : 1.0));
    const totalWeight = weights.reduce((acc, w) => acc + w, 0);
    let pick = rng() * totalWeight;
    let chosen = candidates[candidates.length - 1];
    for (let i = 0; i < candidates.length; i += 1) {
      pick -= weights[i];
      if (pick <= 0) {
        chosen = candidates[i];
        break;
      }
    }

    removeWallBetween(current, chosen);
    visited[chosen.r][chosen.s] = true;
    stack.push({ r: chosen.r, s: chosen.s });
  }

  // BFS shortest path from (0, entrySector) to (rings - 1, exitSector)
  const parentMap = new Map<string, CellNode | null>();
  const keyOf = (r: number, s: number) => `${r}:${s}`;
  const startNode: CellNode = { r: 0, s: entrySector };
  const targetNode: CellNode = { r: rings - 1, s: exitSector };

  const queue: CellNode[] = [startNode];
  parentMap.set(keyOf(startNode.r, startNode.s), null);

  const canMove = (a: CellNode, b: CellNode): boolean => {
    if (a.r === b.r) {
      const count = sectorsPerRing[a.r];
      if ((a.s + 1) % count === b.s) return !hasCwWall[a.r][a.s];
      if ((b.s + 1) % count === a.s) return !hasCwWall[b.r][b.s];
      return false;
    }
    if (b.r === a.r + 1) return !hasInnerWall[b.r][b.s];
    if (a.r === b.r + 1) return !hasInnerWall[a.r][a.s];
    return false;
  };

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.r === targetNode.r && curr.s === targetNode.s) {
      break;
    }
    for (const next of getNeighbors(curr.r, curr.s)) {
      const nextKey = keyOf(next.r, next.s);
      if (!parentMap.has(nextKey) && canMove(curr, next)) {
        parentMap.set(nextKey, curr);
        queue.push({ r: next.r, s: next.s });
      }
    }
  }

  const solutionCells: CellNode[] = [];
  let cursor: CellNode | null = targetNode;
  while (cursor) {
    solutionCells.push(cursor);
    cursor = parentMap.get(keyOf(cursor.r, cursor.s)) ?? null;
  }
  solutionCells.reverse();

  return {
    hasInnerWall,
    hasCwWall,
    entrySector,
    solutionCells,
  };
}

export function generateAppleMaze(
  seed: number,
  difficulty: MazeDifficulty,
  geom: AppleGeometryConfig
): GeneratedAppleMaze {
  const spec = DIFFICULTY_SPECS[difficulty];
  const { rings, coreFrac, sectorsPerRing, exitSector, minSolutionLength } = spec;

  // Pick the most engaging solvable layout across up to 12 deterministic attempts for this seed
  let bestGraph = buildMazeGraph(spec, seed);
  if (bestGraph.solutionCells.length < minSolutionLength) {
    for (let attempt = 1; attempt <= 12; attempt += 1) {
      const candidate = buildMazeGraph(spec, seed + attempt * 7919);
      if (candidate.solutionCells.length > bestGraph.solutionCells.length) {
        bestGraph = candidate;
      }
      if (bestGraph.solutionCells.length >= minSolutionLength) {
        break;
      }
    }
  }

  const { hasInnerWall, hasCwWall, entrySector, solutionCells } = bestGraph;

  // Radial scale boundaries: f[0] = coreFrac, f[rings] = 1.0
  const ringRadii: number[] = Array.from({ length: rings + 1 }, (_, i) => {
    return coreFrac + ((1 - coreFrac) * i) / rings;
  });

  // 1. Full closed apple silhouette fill path
  const outerFillPts = sampleAppleArc(0, TWO_PI, 1.0, geom, 0.04);
  const outerFillPath = pointsToPath(outerFillPts, true);

  // 2. Outer peel stroke path with a crisp open gap at the upper-right exit doorway
  const outerCount = sectorsPerRing[rings - 1];
  const outerDTheta = TWO_PI / outerCount;
  const exitMidAngle = (exitSector + 0.5) * outerDTheta;
  const exitGapHalf = Math.min(outerDTheta * 0.42, 0.105);
  const gapEnd = exitMidAngle + exitGapHalf;
  const gapStartWrapped = exitMidAngle - exitGapHalf + TWO_PI;
  const outerStrokePts = sampleAppleArc(gapEnd, gapStartWrapped, 1.0, geom, 0.04);
  const outerStrokePath = pointsToPath(outerStrokePts, false);

  // Compute exact outward unit normal at exit for the exit arrow
  const exitPoint = applePoint(exitMidAngle, 1.0, geom);
  const pBefore = applePoint(exitMidAngle - 0.02, 1.0, geom);
  const pAfter = applePoint(exitMidAngle + 0.02, 1.0, geom);
  const tx = pAfter.x - pBefore.x;
  const ty = pAfter.y - pBefore.y;
  // Clockwise traversal tangent (tx, ty) -> outward normal is (ty, -tx)
  const normalLen = Math.hypot(tx, ty) || 1;
  const exitOutwardUnit: Point2D = {
    x: ty / normalLen,
    y: -tx / normalLen,
  };

  // 3. Build internal maze walls (merged contiguous concentric arcs + radial spoke walls)
  const mazeWallPaths: string[] = [];

  for (let r = 0; r < rings; r += 1) {
    const count = sectorsPerRing[r];
    const dTheta = TWO_PI / count;
    const fInner = ringRadii[r];
    const fOuter = ringRadii[r + 1];

    // Merge contiguous inner-wall segments on this ring for clean vector strokes
    const walls = hasInnerWall[r];
    const firstOpen = walls.indexOf(false);

    if (firstOpen === -1) {
      // Closed ring (rare, only if no openings on this ring)
      mazeWallPaths.push(pointsToPath(sampleAppleArc(0, TWO_PI, fInner, geom, 0.045), true));
    } else {
      let runStart: number | null = null;
      for (let offset = 0; offset <= count; offset += 1) {
        const idx = (firstOpen + offset) % count;
        const isWall = offset < count && walls[idx];
        if (isWall && runStart === null) {
          runStart = offset;
        } else if (!isWall && runStart !== null) {
          const startSector = firstOpen + runStart;
          const endSector = firstOpen + offset;
          const arcPts = sampleAppleArc(
            startSector * dTheta,
            endSector * dTheta,
            fInner,
            geom,
            0.045
          );
          mazeWallPaths.push(pointsToPath(arcPts, false));
          runStart = null;
        }
      }
    }

    // Radial spoke walls for this ring
    for (let s = 0; s < count; s += 1) {
      if (hasCwWall[r][s]) {
        const angle = (s + 1) * dTheta;
        const pIn = applePoint(angle, fInner, geom);
        const pOut = applePoint(angle, fOuter, geom);
        mazeWallPaths.push(`M ${fmt(pIn.x)} ${fmt(pIn.y)} L ${fmt(pOut.x)} ${fmt(pOut.y)}`);
      }
    }
  }

  // 4. Compute entry point & smooth BFS solution path for Page 2 Answer Key
  const innerDTheta = TWO_PI / sectorsPerRing[0];
  const entryAngleRad = (entrySector + 0.5) * innerDTheta;
  const entryPoint = applePoint(entryAngleRad, coreFrac, geom);
  const solutionStartPoint = applePoint(entryAngleRad, coreFrac * 0.68, geom);

  const solutionPts: Point2D[] = [solutionStartPoint, entryPoint];

  const cellMidAngle = (r: number, s: number) =>
    ((s + 0.5) * TWO_PI) / sectorsPerRing[r];
  const cellMidScale = (r: number) => (ringRadii[r] + ringRadii[r + 1]) / 2;

  if (solutionCells.length > 0) {
    const first = solutionCells[0];
    solutionPts.push(applePoint(cellMidAngle(first.r, first.s), cellMidScale(first.r), geom));

    for (let i = 0; i < solutionCells.length - 1; i += 1) {
      const curr = solutionCells[i];
      const next = solutionCells[i + 1];
      const a1 = cellMidAngle(curr.r, curr.s);
      const a2 = cellMidAngle(next.r, next.s);
      const f1 = cellMidScale(curr.r);
      const f2 = cellMidScale(next.r);

      if (curr.r === next.r) {
        // Smooth concentric arc along corridor midline
        const diff = shortestAngleDiff(a2, a1);
        const arc = sampleAppleArc(a1, a1 + diff, f1, geom, 0.05);
        for (let k = 1; k < arc.length; k += 1) {
          solutionPts.push(arc[k]);
        }
      } else if (next.r === curr.r + 1) {
        // Moving outward: align along current ring to child's angular center first, then step radially out
        if (sectorsPerRing[next.r] !== sectorsPerRing[curr.r]) {
          const diff = shortestAngleDiff(a2, a1);
          const arc = sampleAppleArc(a1, a1 + diff, f1, geom, 0.05);
          for (let k = 1; k < arc.length; k += 1) {
            solutionPts.push(arc[k]);
          }
        }
        solutionPts.push(applePoint(a2, ringRadii[next.r], geom));
        solutionPts.push(applePoint(a2, f2, geom));
      } else if (next.r === curr.r - 1) {
        // Moving inward: step radially in through own doorway first, then align along inner ring
        solutionPts.push(applePoint(a1, ringRadii[curr.r], geom));
        solutionPts.push(applePoint(a1, f2, geom));
        if (sectorsPerRing[curr.r] !== sectorsPerRing[next.r]) {
          const diff = shortestAngleDiff(a2, a1);
          const arc = sampleAppleArc(a1, a1 + diff, f2, geom, 0.05);
          for (let k = 1; k < arc.length; k += 1) {
            solutionPts.push(arc[k]);
          }
        }
      }
    }
  }

  // Exit smoothly through the peel gap toward the exit arrow
  const solutionEndPoint: Point2D = {
    x: exitPoint.x + exitOutwardUnit.x * 18,
    y: exitPoint.y + exitOutwardUnit.y * 18,
  };
  solutionPts.push(exitPoint, solutionEndPoint);

  // Measure top cleft & bottom lowest point for stem and hill alignment
  const topCleftPoint = applePoint(0, 1.0, geom);
  let bottomLowestY = geom.cy;
  for (const pt of outerFillPts) {
    if (pt.y > bottomLowestY) {
      bottomLowestY = pt.y;
    }
  }

  const leftCore = applePoint(Math.PI * 1.5, coreFrac, geom);
  const rightCore = applePoint(Math.PI * 0.5, coreFrac, geom);
  const topCore = applePoint(0, coreFrac, geom);
  const botCore = applePoint(Math.PI, coreFrac, geom);

  return {
    seed,
    difficulty,
    outerFillPath,
    outerStrokePath,
    mazeWallPaths,
    solutionPath: pointsToPath(solutionPts, false),
    solutionStartPoint,
    solutionEndPoint,
    entryPoint,
    entryAngleRad,
    exitPoint,
    exitOutwardUnit,
    topCleftPoint,
    bottomLowestY,
    coreWidth: rightCore.x - leftCore.x,
    coreHeight: botCore.y - topCore.y,
    wallStrokeWidth: spec.wallStrokeWidth,
    solutionStrokeWidth: spec.solutionStrokeWidth,
    solutionCellCount: solutionCells.length,
  };
}
