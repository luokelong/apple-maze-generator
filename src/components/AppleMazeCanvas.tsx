import { useMemo } from 'react';
import type {
  HostTier,
  MazeDifficulty,
  PaperConfig,
  ThemeId,
  ThemeOption,
} from '../types/print';
import {
  DIFFICULTY_SPECS,
  generateAppleMaze,
  type AppleGeometryConfig,
} from '../utils/appleMazeEngine';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white line art ideal for coloring',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#666666]'],
  },
  {
    id: 'classic-orchard',
    name: 'Classic Orchard',
    description: 'Vibrant red apple, fresh green leaf & brown stem',
    isPro: true,
    swatchClasses: ['bg-[#D62828]', 'bg-[#65A30D]', 'bg-[#6B4423]'],
  },
  {
    id: 'warm-harvest',
    name: 'Warm Harvest',
    description: 'Parchment cream, deep crimson & classic serif type',
    isPro: true,
    swatchClasses: ['bg-[#FDF8F0]', 'bg-[#9F2B2B]', 'bg-[#5F7A3D]'],
  },
  {
    id: 'pastel-classroom',
    name: 'Pastel Classroom',
    description: 'Soft coral apple, blush tint & mint meadow accents',
    isPro: true,
    swatchClasses: ['bg-[#FFF5F5]', 'bg-[#E05A5A]', 'bg-[#34A876]'],
  },
];

interface AppleThemePalette {
  pageFill: string;
  appleFill: string;
  appleStroke: string;
  mazeWallStroke: string;
  stemFill: string;
  stemStroke: string;
  stemDetailStroke: string;
  leafFill: string;
  leafStroke: string;
  leafTextFill: string;
  hillStroke: string;
  wormFill: string;
  wormStroke: string;
  wormFeatureFill: string;
  arrowFill: string;
  arrowStroke: string;
  promptFill: string;
  headerLineStroke: string;
  headerLabelFill: string;
  metaFill: string;
  answerBadgeFill: string;
  solutionStroke: string;
  solutionDotFill: string;
  titleFont: string;
  bodyFont: string;
  metaFont: string;
}

const THEME_PALETTES: Record<ThemeId, AppleThemePalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    appleFill: '#FFFFFF',
    appleStroke: '#111111',
    mazeWallStroke: '#222222',
    stemFill: '#FFFFFF',
    stemStroke: '#111111',
    stemDetailStroke: '#777777',
    leafFill: '#FFFFFF',
    leafStroke: '#111111',
    leafTextFill: '#111111',
    hillStroke: '#111111',
    wormFill: '#FFFFFF',
    wormStroke: '#111111',
    wormFeatureFill: '#111111',
    arrowFill: '#FFFFFF',
    arrowStroke: '#111111',
    promptFill: '#111111',
    headerLineStroke: '#555555',
    headerLabelFill: '#222222',
    metaFill: '#666666',
    answerBadgeFill: '#111111',
    solutionStroke: '#333333',
    solutionDotFill: '#111111',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
  },
  'classic-orchard': {
    pageFill: '#FFFFFF',
    appleFill: '#FFFFFF',
    appleStroke: '#D62828',
    mazeWallStroke: '#334155',
    stemFill: '#8D5B34',
    stemStroke: '#5C3A21',
    stemDetailStroke: '#B5845C',
    leafFill: '#F4FBE8',
    leafStroke: '#5D9B1A',
    leafTextFill: '#467B11',
    hillStroke: '#65A30D',
    wormFill: '#FCD5B5',
    wormStroke: '#7C4D30',
    wormFeatureFill: '#3B2314',
    arrowFill: '#FFFFFF',
    arrowStroke: '#475569',
    promptFill: '#1E293B',
    headerLineStroke: '#94A3B8',
    headerLabelFill: '#334155',
    metaFill: '#64748B',
    answerBadgeFill: '#D62828',
    solutionStroke: '#E11D48',
    solutionDotFill: '#BE123C',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
  },
  'warm-harvest': {
    pageFill: '#FDF8F0',
    appleFill: '#FFFDF9',
    appleStroke: '#9F2B2B',
    mazeWallStroke: '#5A4639',
    stemFill: '#7D5435',
    stemStroke: '#4A2F1B',
    stemDetailStroke: '#A77D5C',
    leafFill: '#EFF5E4',
    leafStroke: '#5F7A3D',
    leafTextFill: '#455C2A',
    hillStroke: '#6D8547',
    wormFill: '#F4D5B8',
    wormStroke: '#6E452A',
    wormFeatureFill: '#3A2314',
    arrowFill: '#FFFDF9',
    arrowStroke: '#5A4639',
    promptFill: '#3A281E',
    headerLineStroke: '#A89483',
    headerLabelFill: '#4E392C',
    metaFill: '#7A6758',
    answerBadgeFill: '#9F2B2B',
    solutionStroke: '#C2410C',
    solutionDotFill: '#9A3412',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Times", Georgia, serif',
    metaFont: '"Times", Georgia, serif',
  },
  'pastel-classroom': {
    pageFill: '#F8FAFC',
    appleFill: '#FFF6F6',
    appleStroke: '#E05A5A',
    mazeWallStroke: '#475569',
    stemFill: '#A4785B',
    stemStroke: '#704D36',
    stemDetailStroke: '#C79F85',
    leafFill: '#ECFDF5',
    leafStroke: '#2E9E70',
    leafTextFill: '#1F7A54',
    hillStroke: '#34A876',
    wormFill: '#FDE6B8',
    wormStroke: '#8A5D3B',
    wormFeatureFill: '#3F2B1D',
    arrowFill: '#FFFFFF',
    arrowStroke: '#475569',
    promptFill: '#1E293B',
    headerLineStroke: '#94A3B8',
    headerLabelFill: '#334155',
    metaFill: '#64748B',
    answerBadgeFill: '#E05A5A',
    solutionStroke: '#0284C7',
    solutionDotFill: '#0369A1',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
  },
};

function wrapPromptLines(text: string, maxCharsPerLine: number): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxCharsPerLine) return [cleaned];

  const words = cleaned.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  if (lines.length <= 2) return lines;
  return [lines[0], lines.slice(1).join(' ').slice(0, maxCharsPerLine)];
}

function getLeafFontSize(title: string): number {
  const len = title.length;
  if (len <= 10) return 15;
  if (len <= 14) return 13;
  if (len <= 18) return 11.2;
  return 9.6;
}

export interface AppleMazeCanvasProps {
  difficulty: MazeDifficulty;
  mazeSeed: number;
  includeAnswerKey: boolean;
  leafTitle: string;
  promptText: string;
  showNameDate: boolean;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function AppleMazeCanvas({
  difficulty,
  mazeSeed,
  includeAnswerKey,
  leafTitle,
  promptText,
  showNameDate,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: AppleMazeCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;
  const footerY = heightPt - marginPt - 6;

  // Balanced apple placement for both US Letter and A4 (with or without Name/Date header)
  const appleRx = Math.min(innerW * 0.44, 232);
  const appleRy = appleRx * 0.90;
  const appleCy = innerY + innerH * 0.485 + (showNameDate ? 14 : 0);

  const geom: AppleGeometryConfig = useMemo(
    () => ({
      cx: centerX,
      cy: appleCy,
      rx: appleRx,
      ry: appleRy,
    }),
    [centerX, appleCy, appleRx, appleRy]
  );

  const maze = useMemo(
    () => generateAppleMaze(mazeSeed, difficulty, geom),
    [mazeSeed, difficulty, geom]
  );

  const displayLeafTitle = (leafTitle.trim() || 'APPLE MAZE').toUpperCase();
  const leafFontSize = getLeafFontSize(displayLeafTitle);
  const promptLines = wrapPromptLines(
    promptText.trim() || 'Help the worm to find its way out of the apple!',
    46
  );

  const difficultyLabel = DIFFICULTY_SPECS[difficulty].label;
  const pages = includeAnswerKey ? [false, true] : [false];
  const pageCount = pages.length;
  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  // Stem & leaf anchor relative to the top cleft of the apple
  const stemX = maze.topCleftPoint.x;
  const stemY = maze.topCleftPoint.y + 3;

  // Leaf rotated +29deg clockwise so left tip rises up-left and right tip meets the stem
  const leafAngleDeg = 29;
  const leafHalfLen = 72;
  const leafRad = (leafAngleDeg * Math.PI) / 180;
  const leafAttachX = stemX - 3;
  const leafAttachY = stemY - 30;
  const leafCx = leafAttachX - leafHalfLen * Math.cos(leafRad);
  const leafCy = leafAttachY - leafHalfLen * Math.sin(leafRad);

  // Exit arrow positioned cleanly outside the upper-right opening along outward normal
  const exitArrowBaseX = maze.exitPoint.x + maze.exitOutwardUnit.x * 11;
  const exitArrowBaseY = maze.exitPoint.y + maze.exitOutwardUnit.y * 11;
  const exitArrowAngleDeg =
    (Math.atan2(maze.exitOutwardUnit.y, maze.exitOutwardUnit.x) * 180) / Math.PI + 90;

  // Smiling worm scale & positioning inside central chamber
  const wormScale = Math.min(1, Math.max(0.72, maze.coreWidth / 128));
  const wormAnchorX = centerX + 6 * wormScale;
  const wormAnchorY = appleCy + 2 * wormScale;

  // Start arrow between worm's head and the actual open entry doorway
  const wormNoseX = wormAnchorX - 24 * wormScale;
  const wormNoseY = wormAnchorY;
  const dirToEntryX = maze.entryPoint.x - wormNoseX;
  const dirToEntryY = maze.entryPoint.y - wormNoseY;
  const dirToEntryLen = Math.hypot(dirToEntryX, dirToEntryY) || 1;
  const startArrowUx = dirToEntryX / dirToEntryLen;
  const startArrowUy = dirToEntryY / dirToEntryLen;
  const startArrowMidX = wormNoseX + startArrowUx * (dirToEntryLen * 0.44);
  const startArrowMidY = wormNoseY + startArrowUy * (dirToEntryLen * 0.44);
  const startArrowDeg = (Math.atan2(startArrowUy, startArrowUx) * 180) / Math.PI;

  // Curved hill directly below the twin bottom lobes
  const hillLeftX = innerX + 8;
  const hillRightX = innerX + innerW - 8;
  const hillEdgeY = Math.min(maze.bottomLowestY + 56, footerY - 82);
  const hillApexY = maze.bottomLowestY + 3;
  // Quadratic Bézier midpoint y(0.5) = 0.25*y0 + 0.5*yc + 0.25*y2 => yc = 2*apex - edge
  const hillControlY = 2 * hillApexY - hillEdgeY;

  // Prompt baseline cleanly centered below the curved hill
  const promptBaseY = Math.min(hillEdgeY + 26, footerY - (promptLines.length > 1 ? 42 : 28));

  return (
    <>
      {pages.map((isAnswerKey, pageIndex) => {
        const pageNumber = pageIndex + 1;
        const pageAriaLabel = isAnswerKey
          ? `${displayLeafTitle} Answer Key - Page ${pageNumber} of ${pageCount}`
          : `${displayLeafTitle} Worksheet - Page ${pageNumber} of ${pageCount}`;

        return (
          <div
            key={`${paper.id}-${pageNumber}-${isAnswerKey ? 'key' : 'maze'}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(pageIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={pageAriaLabel}
            >
              {/* Flat sheet background */}
              <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

              {/* Optional Classroom Name & Date Header (Page 1, or subtle label on Page 2) */}
              {showNameDate && !isAnswerKey ? (
                <g>
                  <text
                    x={innerX + 4}
                    y={innerY + 18}
                    fill={palette.headerLabelFill}
                    fontFamily={palette.bodyFont}
                    fontSize={11.5}
                    fontWeight={600}
                    dominantBaseline="alphabetic"
                  >
                    Name:
                  </text>
                  <line
                    x1={innerX + 46}
                    y1={innerY + 19}
                    x2={innerX + 258}
                    y2={innerY + 19}
                    stroke={palette.headerLineStroke}
                    strokeWidth={0.9}
                  />

                  <text
                    x={innerX + innerW - 150}
                    y={innerY + 18}
                    fill={palette.headerLabelFill}
                    fontFamily={palette.bodyFont}
                    fontSize={11.5}
                    fontWeight={600}
                    dominantBaseline="alphabetic"
                  >
                    Date:
                  </text>
                  <line
                    x1={innerX + innerW - 114}
                    y1={innerY + 19}
                    x2={innerX + innerW - 4}
                    y2={innerY + 19}
                    stroke={palette.headerLineStroke}
                    strokeWidth={0.9}
                  />
                </g>
              ) : null}

              {/* Clean Editorial Answer Key Header on Page 2 */}
              {isAnswerKey ? (
                <g>
                  <text
                    x={innerX + 4}
                    y={innerY + 18}
                    fill={palette.answerBadgeFill}
                    fontFamily={palette.titleFont}
                    fontSize={13}
                    fontWeight={700}
                    letterSpacing={0.6}
                    dominantBaseline="alphabetic"
                  >
                    ANSWER KEY
                  </text>
                  <text
                    x={innerX + innerW - 4}
                    y={innerY + 18}
                    fill={palette.metaFill}
                    fontFamily={palette.metaFont}
                    fontSize={9.5}
                    fontWeight={400}
                    textAnchor="end"
                    dominantBaseline="alphabetic"
                  >
                    {`${difficultyLabel} · Maze #${mazeSeed}`}
                  </text>
                </g>
              ) : null}

              {/* Curved Apple Stem */}
              <g>
                <path
                  d={`M ${stemX - 5} ${stemY} Q ${stemX - 2} ${stemY - 46} ${stemX + 34} ${stemY - 94} L ${stemX + 47} ${stemY - 85} Q ${stemX + 10} ${stemY - 40} ${stemX + 5} ${stemY} Z`}
                  fill={palette.stemFill}
                  stroke={palette.stemStroke}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${stemX} ${stemY - 8} Q ${stemX + 4} ${stemY - 46} ${stemX + 36} ${stemY - 86}`}
                  fill="none"
                  stroke={palette.stemDetailStroke}
                  strokeWidth={0.9}
                  strokeLinecap="round"
                />
              </g>

              {/* Angled Leaf with Custom Title */}
              <g transform={`translate(${leafCx.toFixed(2)}, ${leafCy.toFixed(2)}) rotate(${leafAngleDeg})`}>
                <path
                  d={`M ${-leafHalfLen} 0 Q 0 -36 ${leafHalfLen} 0 Q 0 36 ${-leafHalfLen} 0 Z`}
                  fill={palette.leafFill}
                  stroke={palette.leafStroke}
                  strokeWidth={2.6}
                  strokeLinejoin="round"
                />
                <text
                  x={0}
                  y={1}
                  fill={palette.leafTextFill}
                  fontFamily={palette.titleFont}
                  fontSize={leafFontSize}
                  fontWeight={700}
                  letterSpacing={0.6}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {displayLeafTitle}
                </text>
              </g>

              {/* Apple Body Interior Fill */}
              <path d={maze.outerFillPath} fill={palette.appleFill} stroke="none" />

              {/* Concentric Apple-Contour Maze Walls */}
              <g
                fill="none"
                stroke={palette.mazeWallStroke}
                strokeWidth={maze.wallStrokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {maze.mazeWallPaths.map((d, idx) => (
                  <path key={idx} d={d} />
                ))}
              </g>

              {/* Outer Apple Peel Outline (with crisp exit doorway gap at upper-right shoulder) */}
              <path
                d={maze.outerStrokePath}
                fill="none"
                stroke={palette.appleStroke}
                strokeWidth={3.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Page 2 Only: Solved Path Overlay */}
              {isAnswerKey ? (
                <g>
                  <path
                    d={maze.solutionPath}
                    fill="none"
                    stroke={palette.solutionStroke}
                    strokeWidth={maze.solutionStrokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={themeId === 'ink-saver' ? '6 4' : undefined}
                  />
                  <circle
                    cx={maze.solutionStartPoint.x}
                    cy={maze.solutionStartPoint.y}
                    r={3.5}
                    fill={palette.solutionDotFill}
                  />
                  <circle
                    cx={maze.solutionEndPoint.x}
                    cy={maze.solutionEndPoint.y}
                    r={3.2}
                    fill={palette.solutionDotFill}
                  />
                </g>
              ) : null}

              {/* Smiling Segmented Worm in Central Core Chamber */}
              <g transform={`translate(${wormAnchorX.toFixed(2)}, ${wormAnchorY.toFixed(2)}) scale(${wormScale.toFixed(3)})`}>
                {/* Body segments from tail (right) to neck (left) */}
                <ellipse
                  cx={32}
                  cy={-3.5}
                  rx={6.2}
                  ry={5.6}
                  fill={palette.wormFill}
                  stroke={palette.wormStroke}
                  strokeWidth={1.35}
                />
                <ellipse
                  cx={24}
                  cy={-5}
                  rx={7}
                  ry={6.4}
                  fill={palette.wormFill}
                  stroke={palette.wormStroke}
                  strokeWidth={1.35}
                />
                <ellipse
                  cx={15}
                  cy={-3}
                  rx={7.4}
                  ry={6.8}
                  fill={palette.wormFill}
                  stroke={palette.wormStroke}
                  strokeWidth={1.35}
                />
                <ellipse
                  cx={6}
                  cy={0}
                  rx={7.8}
                  ry={7.2}
                  fill={palette.wormFill}
                  stroke={palette.wormStroke}
                  strokeWidth={1.35}
                />
                <ellipse
                  cx={-4}
                  cy={1.2}
                  rx={8}
                  ry={7.5}
                  fill={palette.wormFill}
                  stroke={palette.wormStroke}
                  strokeWidth={1.35}
                />
                {/* Head (left-facing) */}
                <circle
                  cx={-14}
                  cy={-0.5}
                  r={8.6}
                  fill={palette.wormFill}
                  stroke={palette.wormStroke}
                  strokeWidth={1.45}
                />
                {/* Eyes */}
                <circle cx={-17.2} cy={-3.2} r={1.25} fill={palette.wormFeatureFill} />
                <circle cx={-12.5} cy={-3.4} r={1.25} fill={palette.wormFeatureFill} />
                {/* Cheerful Smile */}
                <path
                  d="M -18.5 1.2 Q -15.2 4.6 -11.4 1.4"
                  fill="none"
                  stroke={palette.wormFeatureFill}
                  strokeWidth={1.25}
                  strokeLinecap="round"
                />
              </g>

              {/* Small Directional Start Arrow Pointing Toward Open Entry Doorway */}
              <g
                transform={`translate(${startArrowMidX.toFixed(2)}, ${startArrowMidY.toFixed(2)}) rotate(${startArrowDeg.toFixed(2)})`}
              >
                <line
                  x1={-7}
                  y1={0}
                  x2={7}
                  y2={0}
                  stroke={palette.arrowStroke}
                  strokeWidth={1.45}
                  strokeLinecap="round"
                />
                <polyline
                  points="2.5,-4 7.5,0 2.5,4"
                  fill="none"
                  stroke={palette.arrowStroke}
                  strokeWidth={1.45}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              {/* Outward Exit Arrow Hovering Outside Upper-Right Shoulder */}
              <g
                transform={`translate(${exitArrowBaseX.toFixed(2)}, ${exitArrowBaseY.toFixed(2)}) rotate(${exitArrowAngleDeg.toFixed(2)})`}
              >
                <polygon
                  points="0,-36 12,-19 5.2,-19 5.2,0 -5.2,0 -5.2,-19 -12,-19"
                  fill={palette.arrowFill}
                  stroke={palette.arrowStroke}
                  strokeWidth={1.8}
                  strokeLinejoin="round"
                />
              </g>

              {/* Curved Ground Hill Below Apple */}
              <path
                d={`M ${hillLeftX} ${hillEdgeY} Q ${centerX} ${hillControlY} ${hillRightX} ${hillEdgeY}`}
                fill="none"
                stroke={palette.hillStroke}
                strokeWidth={3.2}
                strokeLinecap="round"
              />

              {/* Centered Bottom Prompt Text */}
              <g>
                {promptLines.map((line, idx) => (
                  <text
                    key={idx}
                    x={centerX}
                    y={promptBaseY + idx * 21}
                    fill={palette.promptFill}
                    fontFamily={palette.titleFont}
                    fontSize={promptLines.length > 1 ? 15.5 : 17.5}
                    fontWeight={700}
                    textAnchor="middle"
                    dominantBaseline="alphabetic"
                  >
                    {line}
                  </text>
                ))}
              </g>

              {/* Subtle Footer Metadata & Conditional Free-Tier Watermark */}
              <text
                x={innerX + 4}
                y={footerY}
                fill={palette.metaFill}
                fontFamily={palette.metaFont}
                fontSize={8}
                dominantBaseline="alphabetic"
              >
                {isAnswerKey
                  ? `${difficultyLabel} · Maze #${mazeSeed} · Answer Key`
                  : `${difficultyLabel} · Maze #${mazeSeed}`}
              </text>

              {showFreeWatermark ? (
                <text
                  x={centerX}
                  y={footerY}
                  fill="#999999"
                  fontFamily={palette.bodyFont}
                  fontSize={8}
                  fontWeight={400}
                  letterSpacing={0.4}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  PrintReadyTool.com
                </text>
              ) : null}

              <text
                x={innerX + innerW - 4}
                y={footerY}
                fill={palette.metaFill}
                fontFamily={palette.metaFont}
                fontSize={8}
                fontWeight={700}
                textAnchor="end"
                dominantBaseline="alphabetic"
              >
                {`Page ${pageNumber} of ${pageCount}`}
              </text>
            </svg>
          </div>
        );
      })}
    </>
  );
}
