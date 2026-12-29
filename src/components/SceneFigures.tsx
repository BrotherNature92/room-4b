import { CHARACTERS } from '../game/characters';

type DexExpression = 'idle' | 'smug' | 'happy' | 'focused' | 'snippy';
type VeraExpression = 'idle' | 'stern' | 'soft' | 'focused';

const INK = '#1c2a2a';
const SKIN_DEX = '#e8b48d';
const SKIN_VERA = '#8a5a3c';

export function DexFigure({ expression }: { expression: DexExpression }) {
  return (
    <g>
      <rect x="70" y="306" width="150" height="152" rx="28" fill="#3b6061" stroke={INK} strokeWidth="5" />
      <rect x="85" y="324" width="120" height="118" rx="20" fill="#4d7778" opacity="0.55" />

      {/* cardigan and shirt */}
      <path
        d="M108 448 C108 374 116 334 154 326 C192 334 200 374 200 448 Z"
        fill={CHARACTERS.dex.accent}
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M134 330 L154 368 L174 330 Z" fill="#fff7e8" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path
        d="M150 336 L158 336 L163 372 L154 382 L146 372 Z"
        fill="#2f6f73"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M118 384 C128 374 136 368 144 365" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      <circle cx="128" cy="404" r="4" fill="#fff7e8" stroke={INK} strokeWidth="2.5" />

      {/* neck and reaching arm */}
      <rect x="142" y="298" width="24" height="32" rx="9" fill={SKIN_DEX} stroke={INK} strokeWidth="4" />
      <path d="M188 345 C216 354 230 374 234 397" fill="none" stroke={INK} strokeWidth="25" strokeLinecap="round" />
      <path d="M188 345 C216 354 230 374 234 397" fill="none" stroke={CHARACTERS.dex.accent} strokeWidth="17" strokeLinecap="round" />
      <circle cx="238" cy="404" r="12" fill={SKIN_DEX} stroke={INK} strokeWidth="4" />

      {/* head */}
      <circle cx="110" cy="274" r="9" fill={SKIN_DEX} stroke={INK} strokeWidth="4" />
      <ellipse cx="154" cy="270" rx="45" ry="48" fill={SKIN_DEX} stroke={INK} strokeWidth="5" />
      <path
        d="M109 270 C101 230 124 206 156 207 C195 205 210 235 201 276 C196 258 186 246 171 242 C154 237 138 243 123 249 C116 255 112 262 109 270 Z"
        fill="#3d2a24"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M133 228 Q153 236 174 225" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M163 208 Q174 195 183 207" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />

      {/* brows */}
      {expression === 'snippy' ? (
        <path d="M130 255 L148 261 M178 255 L160 261" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : expression === 'smug' ? (
        <path d="M131 254 Q140 249 148 253 M160 253 Q169 249 178 254" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : expression === 'focused' ? (
        <path d="M131 258 L148 258 M160 258 L178 258" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : (
        <path d="M131 256 Q140 250 148 254 M160 254 Q169 250 178 256" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      )}

      {/* eyes (looking toward Vera) */}
      {expression === 'smug' ? (
        <>
          <path d="M132 271 Q140 264 148 271" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M160 271 Q168 264 176 271" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        </>
      ) : expression === 'snippy' ? (
        <>
          <path d="M132 272 L147 270" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M161 270 L176 272" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="141" cy="270" r="3.7" fill={INK} />
          <circle cx="172" cy="270" r="3.7" fill={INK} />
        </>
      )}

      <path d="M155 279 Q160 284 155 287" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />

      {expression === 'smug' ? (
        <path d="M138 292 Q156 304 177 290 Q181 286 181 283" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : expression === 'happy' ? (
        <path d="M139 291 Q154 303 171 291" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : expression === 'focused' ? (
        <path d="M143 295 Q154 297 165 294" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      ) : expression === 'snippy' ? (
        <path d="M140 297 Q154 289 170 297" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : (
        <path d="M142 293 Q154 299 167 293" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      )}
    </g>
  );
}

export function VeraFigure({ expression }: { expression: VeraExpression }) {
  return (
    <g>
      <rect x="780" y="306" width="150" height="152" rx="28" fill="#3b6061" stroke={INK} strokeWidth="5" />
      <rect x="795" y="324" width="120" height="118" rx="20" fill="#4d7778" opacity="0.55" />

      {/* blazer and blouse */}
      <path
        d="M808 448 C808 374 814 334 846 326 C878 334 884 374 884 448 Z"
        fill={CHARACTERS.vera.accent}
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M831 329 L846 362 L861 329 Z" fill="#fff6e4" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M831 329 L821 352 M861 329 L871 352" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="846" cy="354" r="2.8" fill="#f3dfb4" stroke={INK} strokeWidth="2" />

      {/* neck, pen, reaching arm */}
      <rect x="834" y="298" width="24" height="32" rx="9" fill={SKIN_VERA} stroke={INK} strokeWidth="4" />
      <path d="M760 403 L746 378" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M760 403 L746 378" fill="none" stroke="#f0c257" strokeWidth="4" strokeLinecap="round" />
      <path d="M814 345 C786 354 772 374 768 397" fill="none" stroke={INK} strokeWidth="25" strokeLinecap="round" />
      <path d="M814 345 C786 354 772 374 768 397" fill="none" stroke={CHARACTERS.vera.accent} strokeWidth="17" strokeLinecap="round" />
      <circle cx="764" cy="404" r="12" fill={SKIN_VERA} stroke={INK} strokeWidth="4" />

      {/* sharp bob behind the face */}
      <path
        d="M795 268 C792 218 818 197 850 197 C886 197 902 224 899 270 L894 316 L876 316 L870 262 L824 262 L819 316 L800 316 Z"
        fill="#2b2438"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <ellipse cx="846" cy="268" rx="43" ry="47" fill={SKIN_VERA} stroke={INK} strokeWidth="5" />

      {/* fringe with a silver streak */}
      <path
        d="M803 258 C807 222 825 203 850 203 C878 203 892 223 892 252 C878 238 866 232 853 231 C836 229 818 237 803 258 Z"
        fill="#2b2438"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M823 236 C829 220 838 210 850 205" fill="none" stroke="#e6ded2" strokeWidth="5" strokeLinecap="round" />
      <circle cx="800" cy="307" r="4.8" fill="#fff7e8" stroke={INK} strokeWidth="3" />

      {/* brows */}
      {expression === 'stern' ? (
        <path d="M819 252 L838 257 M873 251 L855 256" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : expression === 'soft' ? (
        <path d="M821 253 Q830 247 839 252 M853 252 Q862 247 871 253" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      ) : expression === 'focused' ? (
        <path d="M821 255 L838 255 M854 255 L871 254" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      ) : (
        <path d="M821 254 Q830 249 839 253 M853 253 Q862 249 871 254" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      )}

      {/* eyes (looking toward Dex) */}
      {expression === 'stern' ? (
        <>
          <path d="M824 268 L838 268" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M855 267 L869 267" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="829" cy="268" r="3.5" fill={INK} />
          <circle cx="860" cy="267" r="3.5" fill={INK} />
        </>
      )}

      {/* gold glasses */}
      <circle cx="831" cy="268" r="13.5" fill="rgba(255,248,236,0.16)" stroke="#e8b24c" strokeWidth="4" />
      <circle cx="862" cy="267" r="13.5" fill="rgba(255,248,236,0.16)" stroke="#e8b24c" strokeWidth="4" />
      <path d="M844.5 267 Q847 263 848.5 266" fill="none" stroke="#e8b24c" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M817.5 264 L802 258" fill="none" stroke="#e8b24c" strokeWidth="3.6" strokeLinecap="round" />

      <path d="M846 277 Q850 282 846 285" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />

      {expression === 'stern' ? (
        <path d="M837 294 Q846 288 856 294" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : expression === 'soft' ? (
        <path d="M838 290 Q846 299 855 290" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      ) : expression === 'focused' ? (
        <path d="M840 293 L853 292" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      ) : (
        <path d="M840 292 Q846 296 852 292" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      )}
    </g>
  );
}
