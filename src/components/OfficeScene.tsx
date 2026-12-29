import type { KeyboardEvent } from 'react';
import { ACTION_BY_ID } from '../game/actions';
import { CHARACTERS, actorName } from '../game/characters';
import type { ActionId, ActionKind, ActorId, GameState } from '../game/types';
import { DexFigure, VeraFigure } from './SceneFigures';
import { BossAlcove, DexDesk, VeraDesk, WallDecor } from './SceneFurniture';

interface OfficeSceneProps {
  state: GameState;
  inspected: ActorId;
  onInspect: (actor: ActorId) => void;
}

type DexExpression = 'idle' | 'smug' | 'happy' | 'focused' | 'snippy';
type VeraExpression = 'idle' | 'stern' | 'soft' | 'focused';

const INK = '#1c2a2a';

const BUBBLES: Record<ActorId, { cx: number; top: number; width: number }> = {
  dex: { cx: 150, top: 124, width: 186 },
  vera: { cx: 846, top: 122, width: 186 },
};

function dexExpression(state: GameState): DexExpression {
  switch (state.lastActions.dex) {
    case 'dex-mug':
    case 'dex-label':
      return 'smug';
    case 'dex-glare':
      return 'snippy';
    case 'dex-work':
      return 'focused';
    case 'dex-chat':
    case 'dex-favor':
      return 'happy';
    default:
      return 'idle';
  }
}

function veraExpression(state: GameState): VeraExpression {
  switch (state.lastActions.vera) {
    case 'vera-complaint':
    case 'vera-glare':
      return 'stern';
    case 'vera-work':
      return 'focused';
    case 'vera-chat':
    case 'vera-favor':
      return 'soft';
    default:
      return 'idle';
  }
}

function onCharacterKey(event: KeyboardEvent<SVGGElement>, actor: ActorId, onInspect: (actor: ActorId) => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onInspect(actor);
  }
}

function BubbleGlyph({ kind, x, y }: { kind: ActionKind; x: number; y: number }) {
  const light = '#fff8ec';
  switch (kind) {
    case 'prank':
      return (
        <g transform={`translate(${x} ${y})`} fill={light} stroke="none">
          <path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" />
          <circle cx="6" cy="-6" r="1.5" />
        </g>
      );
    case 'complaint':
      return (
        <g transform={`translate(${x} ${y})`} fill={light} stroke="none">
          <rect x="-1.8" y="-8" width="3.6" height="10.5" rx="1.8" />
          <circle cx="0" cy="6" r="2.1" />
        </g>
      );
    case 'glare':
      return (
        <g transform={`translate(${x} ${y})`} fill="none" stroke={light} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-7 -4 L-2 0 L-7 4" />
          <path d="M7 -4 L2 0 L7 4" />
        </g>
      );
    case 'chat':
      return (
        <g transform={`translate(${x} ${y})`} fill={light} stroke="none">
          <circle cx="-5" cy="0" r="1.9" />
          <circle cx="0" cy="0" r="1.9" />
          <circle cx="5" cy="0" r="1.9" />
        </g>
      );
    case 'favor':
      return (
        <g transform={`translate(${x - 7} ${y - 7}) scale(0.6)`} fill={light} stroke="none">
          <path d="M12 21s-8-4.9-8-10.5A4.6 4.6 0 0 1 12 7.4a4.6 4.6 0 0 1 8 3.1C20 16.1 12 21 12 21z" />
        </g>
      );
    case 'work':
    default:
      return (
        <g transform={`translate(${x} ${y})`} fill="none" stroke={light} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-7" y="-6" width="14" height="9" rx="2" />
          <path d="M-9 7 L9 7" />
        </g>
      );
  }
}

function ActionBubble({ actor, actionId, animateKey }: { actor: ActorId; actionId: ActionId; animateKey: string }) {
  const action = ACTION_BY_ID[actionId];
  const { cx, top, width } = BUBBLES[actor];
  const left = cx - width / 2;
  const tailStart = width / 2 - 11;
  const tailTip = width / 2 - 3;
  const accent = CHARACTERS[actor].accent;

  return (
    <g transform={`translate(${left} ${top})`} key={animateKey} aria-hidden="true">
      <g className="action-bubble">
        <path
          d={`M${tailStart} 42 L${tailTip} 60 L${tailStart + 20} 42 Z`}
          fill="#fff8ea"
          stroke={INK}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="2" y="5" width={width} height="46" rx="16" fill={INK} opacity="0.14" />
        <rect x="0" y="0" width={width} height="46" rx="16" fill="#fff8ea" stroke={INK} strokeWidth="4" />
        <circle cx="24" cy="23" r="13" fill={accent} stroke={INK} strokeWidth="3" />
        <BubbleGlyph kind={action.kind} x={24} y={23} />
        <text x="45" y="29" className="svg-bubble-label">
          {action.label}
        </text>
      </g>
    </g>
  );
}

function SelectHalo({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g className="select-halo" aria-hidden="true">
      <ellipse cx={cx} cy={cy} rx="68" ry="66" fill="none" stroke="#fff4da" strokeWidth="9" opacity="0.92" />
      <ellipse className="select-halo__dash" cx={cx} cy={cy} rx="68" ry="66" fill="none" stroke={INK} strokeWidth="3.2" strokeDasharray="9 8" strokeLinecap="round" />
    </g>
  );
}

export function OfficeScene({ state, inspected, onInspect }: OfficeSceneProps) {
  const dexExpr = dexExpression(state);
  const veraExpr = veraExpression(state);
  const tickKey = (state.day - 1) * 8 + state.shift;
  const lastDexAction = state.lastActions.dex;
  const lastVeraAction = state.lastActions.vera;

  return (
    <div className="scene-scroll">
      <svg
        className="scene-svg"
        viewBox="0 0 1000 560"
        role="img"
        aria-label={`Office room with ${actorName('dex')} at the left desk, ${actorName('vera')} at the right desk, and an empty boss chair at the back.`}
      >
        <defs>
          <linearGradient id="wallWash" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dce8dd" />
            <stop offset="1" stopColor="#c6d8cf" />
          </linearGradient>
          <linearGradient id="floorWash" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e2b07e" />
            <stop offset="1" stopColor="#cf9461" />
          </linearGradient>
          <pattern id="wallDots" width="26" height="26" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.2" fill="#ffffff" opacity="0.28" />
          </pattern>
        </defs>

        {/* wall */}
        <rect x="0" y="0" width="1000" height="320" fill="url(#wallWash)" />
        <rect x="0" y="0" width="1000" height="320" fill="url(#wallDots)" />
        <rect x="0" y="0" width="1000" height="12" fill={INK} opacity="0.85" />
        <rect x="0" y="298" width="1000" height="22" fill="#f3e8d5" stroke={INK} strokeWidth="4" />

        <WallDecor />
        <BossAlcove />

        {/* floor */}
        <rect x="0" y="318" width="1000" height="242" fill="url(#floorWash)" />
        <line x1="0" y1="318" x2="1000" y2="318" stroke={INK} strokeWidth="5" />
        <g stroke="#b77f52" strokeWidth="2.5" opacity="0.55">
          <path d="M0 366 H1000" />
          <path d="M0 430 H1000" />
          <path d="M0 508 H1000" />
          <path d="M84 318 L44 366 M250 318 L228 366 M420 318 L412 366 M610 318 L618 366 M790 318 L826 366 M936 318 L984 366" />
          <path d="M152 366 L110 430 M350 366 L328 430 M530 366 L534 430 M710 366 L736 430 M880 366 L918 430" />
        </g>

        {/* boss dais and centre rug */}
        <ellipse cx="500" cy="453" rx="142" ry="86" fill="#8d4a3b" opacity="0.16" />
        <ellipse cx="500" cy="448" rx="140" ry="84" fill="#b75f4c" stroke={INK} strokeWidth="4" />
        <ellipse cx="500" cy="448" rx="118" ry="67" fill="none" stroke="#edcfa1" strokeWidth="4" strokeDasharray="11 10" opacity="0.9" />
        <ellipse cx="500" cy="448" rx="94" ry="49" fill="#c06955" />
        <rect x="356" y="294" width="288" height="20" rx="7" fill="#a9734c" stroke={INK} strokeWidth="4" />
        <rect x="372" y="278" width="256" height="22" rx="7" fill="#d3a16f" stroke={INK} strokeWidth="4" />
        <text x="500" y="294" textAnchor="middle" className="svg-dais-label">
          RESERVED
        </text>

        {/* Dex, left desk */}
        <g
          className={`character-hit ${inspected === 'dex' ? 'is-selected' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={`Inspect ${actorName('dex')}`}
          aria-pressed={inspected === 'dex'}
          onClick={() => onInspect('dex')}
          onKeyDown={(event) => onCharacterKey(event, 'dex', onInspect)}
        >
          <title>{`Inspect ${actorName('dex')}`}</title>
          {inspected === 'dex' && <SelectHalo cx={154} cy={266} />}
          <g key={`dex-figure-${lastDexAction ?? 'idle'}-${tickKey}`} className={`figure-pop ${lastDexAction ? 'figure-pop--active' : ''}`}>
            <DexFigure expression={dexExpr} />
          </g>
          <DexDesk />
          <rect className="character-hit__pad" x="36" y="198" width="414" height="334" fill="transparent" />
        </g>

        {/* Vera, right desk */}
        <g
          className={`character-hit ${inspected === 'vera' ? 'is-selected' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={`Inspect ${actorName('vera')}`}
          aria-pressed={inspected === 'vera'}
          onClick={() => onInspect('vera')}
          onKeyDown={(event) => onCharacterKey(event, 'vera', onInspect)}
        >
          <title>{`Inspect ${actorName('vera')}`}</title>
          {inspected === 'vera' && <SelectHalo cx={846} cy={266} />}
          <g key={`vera-figure-${lastVeraAction ?? 'idle'}-${tickKey}`} className={`figure-pop ${lastVeraAction ? 'figure-pop--active' : ''}`}>
            <VeraFigure expression={veraExpr} />
          </g>
          <VeraDesk />
          <rect className="character-hit__pad" x="550" y="198" width="414" height="334" fill="transparent" />
        </g>

        {/* action bubbles sit on top of everything */}
        {lastDexAction && <ActionBubble actor="dex" actionId={lastDexAction} animateKey={`dex-bubble-${tickKey}`} />}
        {lastVeraAction && <ActionBubble actor="vera" actionId={lastVeraAction} animateKey={`vera-bubble-${tickKey}`} />}
      </svg>
    </div>
  );
}
