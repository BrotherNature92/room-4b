import { CHARACTERS, actorName } from '../game/characters';

const INK = '#1c2a2a';

function FolderStack() {
  return (
    <g>
      <rect x="720" y="398" width="54" height="11" rx="3" fill="#e8c26a" stroke={INK} strokeWidth="3.5" />
      <rect x="716" y="390" width="54" height="11" rx="3" fill="#efa587" stroke={INK} strokeWidth="3.5" />
      <rect x="712" y="381" width="54" height="12" rx="3" fill="#f6e4c5" stroke={INK} strokeWidth="3.5" />
      <path d="M714 383 H752" stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

function Mug({ x, y, accent }: { x: number; y: number; accent: string }) {
  return (
    <g>
      <path d={`M${x + 27} ${y + 8} Q${x + 40} ${y + 8} ${x + 39} ${y + 18} Q${x + 38} ${y + 26} ${x + 27} ${y + 24}`} fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      <rect x={x} y={y} width="29" height="31" rx="7" fill="#fff8ec" stroke={INK} strokeWidth="4" />
      <rect x={x + 3} y={y + 13} width="23" height="8" rx="1.5" fill={accent} />
      <path d={`M${x + 9} ${y - 7} Q${x + 5} ${y - 13} ${x + 9} ${y - 18}`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" opacity="0.45" />
      <path d={`M${x + 19} ${y - 7} Q${x + 15} ${y - 13} ${x + 19} ${y - 18}`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" opacity="0.45" />
    </g>
  );
}

export function DexDesk() {
  return (
    <g>
      <ellipse cx="240" cy="526" rx="192" ry="16" fill="#472714" opacity="0.18" />
      <rect x="62" y="438" width="372" height="86" rx="8" fill="#bc7b4c" stroke={INK} strokeWidth="5" />
      <rect x="78" y="452" width="54" height="28" rx="5" fill="#cf905b" stroke={INK} strokeWidth="3.5" />
      <circle cx="120" cy="466" r="4" fill={INK} />
      <rect x="78" y="486" width="54" height="28" rx="5" fill="#cf905b" stroke={INK} strokeWidth="3.5" />
      <circle cx="120" cy="500" r="4" fill={INK} />
      <rect x="354" y="452" width="58" height="28" rx="5" fill="#cf905b" stroke={INK} strokeWidth="3.5" />
      <circle cx="390" cy="466" r="4" fill={INK} />
      <rect x="354" y="486" width="58" height="28" rx="5" fill="#cf905b" stroke={INK} strokeWidth="3.5" />
      <circle cx="390" cy="500" r="4" fill={INK} />

      <rect x="46" y="410" width="404" height="34" rx="11" fill="#e6aa6c" stroke={INK} strokeWidth="5" />
      <line x1="62" y1="419" x2="432" y2="419" stroke="#f6ca98" strokeWidth="3" strokeLinecap="round" opacity="0.85" />

      {/* laptop */}
      <rect x="298" y="399" width="66" height="12" rx="5" fill="#d8d4c6" stroke={INK} strokeWidth="4" />
      <g transform="rotate(-7 302 401)">
        <rect x="298" y="354" width="66" height="48" rx="8" fill="#315557" stroke={INK} strokeWidth="4" />
        <rect x="306" y="362" width="50" height="31" rx="4" fill="#8fc4c6" />
        <path d="M312 370 H348 M312 377 H340 M312 384 H345" stroke="#315557" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
      </g>
      <rect x="377" y="386" width="24" height="25" rx="4" fill="#f0c257" stroke={INK} strokeWidth="3.5" />
      <path d="M384 386 L386 373 M392 386 L396 375" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M384 386 L386 375 M392 386 L396 377" stroke="#e9633a" strokeWidth="2.2" strokeLinecap="round" />

      {/* sticky notes */}
      <rect x="84" y="398" width="28" height="22" rx="3" fill="#f4d87c" stroke={INK} strokeWidth="3" transform="rotate(-4 98 409)" />
      <rect x="104" y="390" width="25" height="21" rx="3" fill="#f0a98a" stroke={INK} strokeWidth="3" transform="rotate(5 116 400)" />

      {/* nameplate */}
      <rect x="104" y="453" width="100" height="30" rx="8" fill="#fff6e7" stroke={INK} strokeWidth="4" />
      <circle cx="117" cy="468" r="4" fill={CHARACTERS.dex.accent} />
      <text x="158" y="473" textAnchor="middle" className="svg-nameplate">
        {actorName('dex').toUpperCase()}
      </text>
    </g>
  );
}

export function VeraDesk() {
  return (
    <g>
      <ellipse cx="760" cy="526" rx="192" ry="16" fill="#472714" opacity="0.18" />
      <rect x="566" y="438" width="372" height="86" rx="8" fill="#bc7b4c" stroke={INK} strokeWidth="5" />
      <rect x="588" y="452" width="58" height="28" rx="5" fill="#cf905b" stroke={INK} strokeWidth="3.5" />
      <circle cx="610" cy="466" r="4" fill={INK} />
      <rect x="588" y="486" width="58" height="28" rx="5" fill="#cf905b" stroke={INK} strokeWidth="3.5" />
      <circle cx="610" cy="500" r="4" fill={INK} />
      <rect x="868" y="452" width="54" height="28" rx="5" fill="#cf905b" stroke={INK} strokeWidth="3.5" />
      <circle cx="900" cy="466" r="4" fill={INK} />
      <rect x="868" y="486" width="54" height="28" rx="5" fill="#cf905b" stroke={INK} strokeWidth="3.5" />
      <circle cx="900" cy="500" r="4" fill={INK} />

      <rect x="550" y="410" width="404" height="34" rx="11" fill="#e6aa6c" stroke={INK} strokeWidth="5" />
      <line x1="568" y1="419" x2="938" y2="419" stroke="#f6ca98" strokeWidth="3" strokeLinecap="round" opacity="0.85" />

      {/* laptop */}
      <rect x="632" y="399" width="66" height="12" rx="5" fill="#d8d4c6" stroke={INK} strokeWidth="4" />
      <g transform="rotate(7 698 401)">
        <rect x="632" y="354" width="66" height="48" rx="8" fill="#315557" stroke={INK} strokeWidth="4" />
        <rect x="640" y="362" width="50" height="31" rx="4" fill="#8fc4c6" />
        <path d="M646 370 H682 M646 377 H674 M646 384 H679" stroke="#315557" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
      </g>
      <FolderStack />
      <Mug x={778} y={381} accent={CHARACTERS.vera.accent} />

      {/* nameplate */}
      <rect x="792" y="453" width="108" height="30" rx="8" fill="#fff6e7" stroke={INK} strokeWidth="4" />
      <circle cx="806" cy="468" r="4" fill={CHARACTERS.vera.accent} />
      <text x="851" y="473" textAnchor="middle" className="svg-nameplate">
        {actorName('vera').toUpperCase()}
      </text>
    </g>
  );
}

export function WallDecor() {
  return (
    <g>
      {/* window */}
      <g>
        <rect x="44" y="44" width="180" height="132" rx="11" fill="#f7eedc" stroke={INK} strokeWidth="5" />
        <rect x="55" y="55" width="158" height="110" rx="5" fill="#b7dde8" stroke={INK} strokeWidth="3" />
        <circle cx="187" cy="82" r="15" fill="#f6d77a" stroke={INK} strokeWidth="3" />
        <path d="M72 98 Q84 84 99 96 Q110 88 121 99" fill="none" stroke="#fffaf0" strokeWidth="7" strokeLinecap="round" opacity="0.9" />
        <path d="M139 78 Q147 70 157 78" fill="none" stroke="#fffaf0" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
        <rect x="61" y="133" width="24" height="32" fill="#7aa6b5" stroke={INK} strokeWidth="2.5" />
        <rect x="89" y="120" width="27" height="45" fill="#93bac7" stroke={INK} strokeWidth="2.5" />
        <rect x="120" y="138" width="22" height="27" fill="#7aa6b5" stroke={INK} strokeWidth="2.5" />
        <rect x="155" y="126" width="25" height="39" fill="#93bac7" stroke={INK} strokeWidth="2.5" />
        <rect x="184" y="140" width="22" height="25" fill="#7aa6b5" stroke={INK} strokeWidth="2.5" />
        <path d="M134 56 V165 M55 113 H213" fill="none" stroke={INK} strokeWidth="4" />
        <rect x="34" y="173" width="200" height="13" rx="6.5" fill="#f7eedc" stroke={INK} strokeWidth="4" />
        <rect x="204" y="154" width="20" height="19" rx="4" fill="#d68c5e" stroke={INK} strokeWidth="3" />
        <path d="M214 154 C211 144 212 137 216 132 C220 139 220 147 217 154" fill="#5f8f6c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      </g>

      {/* rules poster */}
      <g transform="rotate(-2 292 128)">
        <rect x="248" y="72" width="96" height="122" rx="6" fill={INK} opacity="0.16" />
        <rect x="244" y="68" width="96" height="122" rx="6" fill="#fff7e8" stroke={INK} strokeWidth="4" />
        <rect x="274" y="63" width="36" height="11" rx="3" fill="#f0c257" opacity="0.9" />
        <text x="292" y="93" textAnchor="middle" className="svg-poster-title">
          RULES
        </text>
        <rect x="258" y="103" width="68" height="5" rx="2.5" fill="#cfc2ad" />
        <rect x="258" y="114" width="54" height="5" rx="2.5" fill="#cfc2ad" />
        <rect x="258" y="125" width="62" height="5" rx="2.5" fill="#cfc2ad" />
        <g transform="rotate(-3 292 157)">
          <rect x="255" y="144" width="74" height="26" rx="6" fill="#f4d87c" stroke={INK} strokeWidth="3" />
          <text x="292" y="161" textAnchor="middle" className="svg-poster-note">
            NO PRANKS
          </text>
        </g>
        <path d="M262 180 H322" stroke="#cfc2ad" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* notice board */}
      <g>
        <rect x="760" y="38" width="184" height="92" rx="8" fill={INK} opacity="0.15" />
        <rect x="760" y="34" width="184" height="92" rx="8" fill="#c99863" stroke={INK} strokeWidth="5" />
        <g transform="rotate(-3 836 82)">
          <rect x="794" y="48" width="82" height="64" rx="4" fill="#fff5dc" stroke={INK} strokeWidth="3" />
          <circle cx="835" cy="53" r="4" fill="#e9633a" stroke={INK} strokeWidth="2.5" />
          <text x="835" y="70" textAnchor="middle" className="svg-memo-title">
            MEMO
          </text>
          <path d="M804 78 H864 M804 85 H854 M804 92 H860" stroke="#b9aa92" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g transform="rotate(2 894 84)">
          <rect x="884" y="48" width="46" height="64" rx="4" fill="#fff7e8" stroke={INK} strokeWidth="3" />
          <rect x="884" y="48" width="46" height="13" rx="3" fill="#e9633a" stroke={INK} strokeWidth="3" />
          <g fill="#cfc2ad">
            <circle cx="892" cy="70" r="2.3" />
            <circle cx="902" cy="70" r="2.3" />
            <circle cx="912" cy="70" r="2.3" />
            <circle cx="922" cy="70" r="2.3" />
            <circle cx="892" cy="79" r="2.3" />
            <circle cx="902" cy="79" r="2.3" />
            <circle cx="912" cy="79" r="2.3" />
            <circle cx="922" cy="79" r="2.3" />
            <circle cx="892" cy="88" r="2.3" />
            <circle cx="902" cy="88" r="2.3" />
            <circle cx="912" cy="88" r="2.3" />
            <circle cx="922" cy="88" r="2.3" />
            <circle cx="892" cy="97" r="2.3" />
            <circle cx="902" cy="97" r="2.3" />
            <circle cx="912" cy="97" r="2.3" />
            <circle cx="922" cy="97" r="2.3" />
          </g>
          <circle cx="902" cy="88" r="5.5" fill="none" stroke="#e9633a" strokeWidth="2.5" />
        </g>
      </g>
    </g>
  );
}

export function BossAlcove() {
  return (
    <g>
      <path d="M388 304 V126 A112 112 0 0 1 612 126 V304 Z" fill="#263d3c" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d="M401 304 V127 A99 99 0 0 1 599 127 V304 Z" fill="#1a2d2e" />
      <ellipse cx="500" cy="224" rx="98" ry="64" fill="#314e4c" opacity="0.65" />
      <ellipse cx="500" cy="272" rx="64" ry="13" fill="#0b1515" opacity="0.55" />

      {/* empty high-backed chair */}
      <rect x="491" y="222" width="18" height="36" rx="4" fill="#2b2022" stroke={INK} strokeWidth="4" />
      <path d="M468 266 Q500 246 532 266" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <circle cx="464" cy="270" r="6" fill={INK} />
      <circle cx="500" cy="274" r="6" fill={INK} />
      <circle cx="536" cy="270" r="6" fill={INK} />
      <rect x="438" y="170" width="11" height="38" rx="4" fill="#2b2022" stroke={INK} strokeWidth="3.5" />
      <rect x="424" y="156" width="38" height="16" rx="8" fill="#5a2633" stroke={INK} strokeWidth="4" />
      <rect x="551" y="170" width="11" height="38" rx="4" fill="#2b2022" stroke={INK} strokeWidth="3.5" />
      <rect x="538" y="156" width="38" height="16" rx="8" fill="#5a2633" stroke={INK} strokeWidth="4" />
      <rect x="454" y="108" width="92" height="106" rx="27" fill="#6b2d3c" stroke={INK} strokeWidth="5" />
      <rect x="467" y="121" width="66" height="79" rx="18" fill="#7d3a4b" stroke="#4d1f2a" strokeWidth="3" />
      <g fill="#4d1f2a">
        <circle cx="484" cy="143" r="3.3" />
        <circle cx="500" cy="150" r="3.3" />
        <circle cx="516" cy="143" r="3.3" />
        <circle cx="490" cy="170" r="3.3" />
        <circle cx="510" cy="170" r="3.3" />
      </g>
      <rect x="444" y="192" width="112" height="35" rx="15" fill="#7d3a4b" stroke={INK} strokeWidth="5" />
      <path d="M458 200 Q500 193 542 200" fill="none" stroke="#a76272" strokeWidth="3" strokeLinecap="round" opacity="0.8" />

      {/* hint card */}
      <rect x="392" y="23" width="220" height="82" rx="16" fill={INK} opacity="0.3" />
      <rect x="388" y="16" width="224" height="82" rx="16" fill="#fff8ea" stroke={INK} strokeWidth="5" />
      <text x="500" y="38" textAnchor="middle" className="svg-boss-title">
        THE BOSS CHAIR
      </text>
      <text x="500" y="58" textAnchor="middle" className="svg-boss-line">
        Empty for now.
      </text>
      <text x="500" y="77" textAnchor="middle" className="svg-boss-line svg-boss-line--italic">
        It will matter later.
      </text>
    </g>
  );
}
