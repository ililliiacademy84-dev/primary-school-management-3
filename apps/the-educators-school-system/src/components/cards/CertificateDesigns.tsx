import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { GraduationCap } from 'lucide-react';

export type CertProps = {
  name: string; subtitle?: string; heading: string; kind: 'APPRECIATION' | 'PARTICIPATION' | 'ACHIEVEMENT' | 'COMPLETION' | string;
  body: string; date: string; school: string; signer: string; signerTitle: string; logo?: string | null; award?: string;
};

export const CERT_DESIGNS = [
  { id: 'crimson', label: 'Crimson Appreciation' },
  { id: 'emerald', label: 'Emerald Greek-Key Participation' },
  { id: 'navygold', label: 'Navy & Gold Award' },
  { id: 'blueribbon', label: 'Blue Ribbon Executive' },
  { id: 'filigree', label: 'Gold Filigree Classic' },
  { id: 'geometric', label: 'Bold Geometric' },
] as const;
export type CertDesign = (typeof CERT_DESIGNS)[number]['id'];

const F = {
  script: { fontFamily: "'Great Vibes', cursive" } as CSSProperties,
  black: { fontFamily: "'UnifrakturMaguntia', serif" } as CSSProperties,
  serif: { fontFamily: "'Playfair Display', serif" } as CSSProperties,
  bold: { fontFamily: "'Oswald', 'Arial Narrow', sans-serif" } as CSSProperties,
  sans: { fontFamily: "'Poppins', sans-serif" } as CSSProperties,
  italic: { fontFamily: "'Cormorant Garamond', serif", fontStyle: 'italic' } as CSSProperties,
};

function Page({ children, bg }: { children: ReactNode; bg: string }) {
  return (
    <div className="cert-page relative mx-auto aspect-[1.414/1] w-full max-w-5xl overflow-hidden text-black shadow-xl [container-type:inline-size] print:shadow-none" style={{ background: bg }}>
      {children}
    </div>
  );
}

export function Logo({ src, school, size = 9, ring = '#c9a227' }: { src?: string | null; school: string; size?: number; ring?: string }) {
  const s = { width: `${size}cqw`, height: `${size}cqw`, borderColor: ring } as CSSProperties;
  return src
    ? <img src={src} alt={school} className="rounded-full border-[0.3cqw] bg-white object-contain p-[0.3cqw]" style={s} />
    : <div className="flex items-center justify-center rounded-full border-[0.3cqw] bg-white" style={s}><GraduationCap style={{ width: '55%', height: '55%', color: '#0b2a55' }} /></div>;
}

function Seal({ text, color = '#c9a227', dark = '#0b2a55', ribbon = '#b3121b', size = 13 }: { text: string; color?: string; dark?: string; ribbon?: string; size?: number }) {
  return (
    <div className="relative" style={{ width: `${size}cqw`, height: `${size * 1.25}cqw` }}>
      <svg viewBox="0 0 100 125" className="absolute inset-0 h-full w-full">
        <path d="M30 70 L18 122 L33 112 L42 124 L50 78Z" fill={ribbon} /><path d="M70 70 L82 122 L67 112 L58 124 L50 78Z" fill={ribbon} />
        {Array.from({ length: 24 }).map((_, i) => <circle key={i} cx={50 + 44 * Math.cos((i / 24) * 6.283)} cy={48 + 44 * Math.sin((i / 24) * 6.283)} r="7" fill={color} />)}
        <circle cx="50" cy="48" r="42" fill={color} /><circle cx="50" cy="48" r="35" fill={dark} /><circle cx="50" cy="48" r="31" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="2 2" />
      </svg>
      <div className="absolute inset-x-0 flex flex-col items-center justify-center text-center leading-tight" style={{ top: `${size * 0.15}cqw`, height: `${size * 0.6}cqw`, color, ...F.bold }}>
        <span style={{ fontSize: `${size * 0.11}cqw` }}>★ ★ ★</span><span style={{ fontSize: `${size * 0.16}cqw`, fontWeight: 700 }}>{text}</span>
      </div>
    </div>
  );
}

function Sign({ label, value, color = '#111', line = '#111', font = F.sans }: { label: string; value?: string; color?: string; line?: string; font?: CSSProperties }) {
  return (
    <div className="text-center" style={{ width: '22cqw', color }}>
      <div style={{ ...F.script, fontSize: '2.4cqw', minHeight: '3.2cqw', lineHeight: 1.2 }}>{value}</div>
      <div style={{ borderTop: `0.2cqw solid ${line}` }} />
      <div className="mt-[0.5cqw] font-semibold uppercase" style={{ ...font, fontSize: '1.15cqw', letterSpacing: '0.1cqw' }}>{label}</div>
    </div>
  );
}

const pattern = (c: string) => `repeating-linear-gradient(45deg, ${c} 0 1px, transparent 1px 14px), repeating-linear-gradient(-45deg, ${c} 0 1px, transparent 1px 14px)`;
const waves = (c: string) => `repeating-radial-gradient(circle at 70% 30%, transparent 0 18px, ${c} 18px 19px)`;

function Crimson(p: CertProps) {
  return (
    <Page bg={`${waves('rgba(0,0,0,0.035)')}, #fbfbfb`}>
      <div className="absolute" style={{ right: '-6cqw', top: '-8cqw', width: '26cqw', height: '26cqw', background: '#9b1028', borderRadius: '5cqw', transform: 'rotate(45deg)' }} />
      <div className="absolute" style={{ right: '-14cqw', top: '10cqw', width: '22cqw', height: '22cqw', background: '#17191d', borderRadius: '5cqw', transform: 'rotate(45deg)' }} />
      <div className="absolute" style={{ left: '-10cqw', bottom: '-12cqw', width: '28cqw', height: '28cqw', background: '#9b1028', borderRadius: '5cqw', transform: 'rotate(45deg)' }} />
      <div className="absolute" style={{ left: '-16cqw', bottom: '12cqw', width: '22cqw', height: '22cqw', background: '#17191d', borderRadius: '5cqw', transform: 'rotate(45deg)' }} />
      <div className="absolute" style={{ left: '4cqw', top: '4cqw' }}><Logo src={p.logo} school={p.school} size={11} ring="#9b1028" /></div>
      <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: '4cqw' }}>
        <div className="flex items-end" style={{ ...F.black, fontSize: '8.5cqw', lineHeight: 1 }}>
          <span className="flex items-center justify-center text-white" style={{ background: '#c8202f', width: '8cqw', height: '10cqw' }}>{p.heading[0]}</span>{p.heading.slice(1)}
        </div>
        <div className="relative mt-[1.5cqw] flex items-center">
          <div style={{ width: 0, height: 0, borderTop: '2.2cqw solid transparent', borderBottom: '2.2cqw solid transparent', borderRight: '3cqw solid #17191d' }} />
          <div className="border-[0.3cqw] border-black bg-white px-[2cqw] py-[0.4cqw] font-bold uppercase" style={{ ...F.sans, color: '#9b1028', fontSize: '2.4cqw', letterSpacing: '0.15cqw' }}>of {p.kind.toLowerCase()}</div>
          <div style={{ width: 0, height: 0, borderTop: '2.2cqw solid transparent', borderBottom: '2.2cqw solid transparent', borderLeft: '3cqw solid #17191d' }} />
        </div>
        <div className="mt-[3cqw] uppercase" style={{ ...F.sans, fontSize: '2cqw', letterSpacing: '0.2cqw', color: '#222' }}>This certificate is proudly presented to</div>
        <div style={{ ...F.script, color: '#c8202f', fontSize: '7.5cqw', lineHeight: 1.3 }}>{p.name}</div>
        <div style={{ width: '56cqw', borderTop: '0.25cqw solid #111' }} />
        {p.subtitle && <div className="mt-[0.8cqw] font-semibold" style={{ ...F.sans, fontSize: '1.9cqw' }}>{p.subtitle}</div>}
        <p className="mt-[0.8cqw] text-justify" style={{ ...F.serif, width: '58cqw', fontSize: '1.45cqw', lineHeight: 1.35 }}>{p.body}</p>
      </div>
      <div className="absolute flex justify-between" style={{ left: '30cqw', right: '22cqw', bottom: '5cqw' }}><Sign label="Date" value={p.date} /><Sign label={p.signerTitle} value={p.signer} /></div>
      <div className="absolute flex items-center justify-center rounded-full text-center text-white" style={{ right: '6cqw', bottom: '9cqw', width: '9cqw', height: '9cqw', background: '#17191d', border: '0.5cqw solid #fff', outline: '0.2cqw solid #17191d', ...F.sans, fontSize: '1.3cqw', lineHeight: 1.15 }}>{p.award ?? 'BEST AWARD'}<br />★ ★ ★</div>
    </Page>
  );
}

function GreekKey({ style }: { style: CSSProperties }) {
  return (
    <svg viewBox="0 0 60 60" className="absolute" style={style}><path d="M0 0H60V12H12V24H36V36H24V48H48V60H0Z M12 36H0 M24 12V36" fill="none" stroke="#111" strokeWidth="5" /></svg>
  );
}

function Emerald(p: CertProps) {
  return (
    <Page bg={`${pattern('rgba(120,100,60,0.08)')}, #f4efe2`}>
      <div className="absolute rounded-full" style={{ left: '-30cqw', top: '-40cqw', width: '70cqw', height: '70cqw', border: '4cqw solid #0f6b3a', borderRightColor: 'transparent', borderBottomColor: 'transparent', transform: 'rotate(-20deg)' }} />
      <div className="absolute rounded-full" style={{ left: '-33cqw', top: '-43cqw', width: '76cqw', height: '76cqw', border: '2cqw solid #111', borderRightColor: 'transparent', borderBottomColor: 'transparent', transform: 'rotate(-20deg)' }} />
      <div className="absolute rounded-full" style={{ right: '-30cqw', bottom: '-40cqw', width: '70cqw', height: '70cqw', border: '4cqw solid #0f6b3a', borderLeftColor: 'transparent', borderTopColor: 'transparent', transform: 'rotate(-20deg)' }} />
      <div className="absolute" style={{ inset: '4cqw 5cqw', border: '0.45cqw solid #111' }} />
      <GreekKey style={{ right: '4cqw', top: '3cqw', width: '7cqw' }} /><GreekKey style={{ left: '4cqw', bottom: '3cqw', width: '7cqw', transform: 'rotate(180deg)' }} />
      <div className="absolute flex w-full items-center justify-center gap-[2cqw]" style={{ top: '8cqw' }}>
        <Seal text="SEAL" size={10} />
        <div className="text-center" style={{ ...F.bold, color: '#3d3d3d' }}><div style={{ fontSize: '8cqw', lineHeight: 1, fontWeight: 700 }}>{p.heading.toUpperCase()}</div><div style={{ fontSize: '3.6cqw', letterSpacing: '0.3cqw' }}>OF {p.kind}</div></div>
        <Logo src={p.logo} school={p.school} size={10} ring="#0f6b3a" />
      </div>
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: '30cqw' }}>
        <div className="font-bold uppercase" style={{ ...F.sans, color: '#444', fontSize: '1.9cqw' }}>This certificate is proudly presented to</div>
        <div style={{ ...F.script, fontSize: '5.5cqw', lineHeight: 1.4 }}>{p.name}</div>
        <div style={{ width: '46cqw', borderTop: '0.2cqw solid #111' }} />
        <p className="mt-[1.2cqw]" style={{ ...F.italic, width: '72cqw', fontSize: '2cqw', lineHeight: 1.35 }}>{p.body}</p>
      </div>
      <div className="absolute flex justify-between" style={{ left: '14cqw', right: '14cqw', bottom: '8cqw' }}><Sign label={p.signerTitle} value={p.signer} font={F.italic} /><Sign label="Date" value={p.date} font={F.italic} /></div>
    </Page>
  );
}

function NavyGold(p: CertProps) {
  return (
    <Page bg={`${pattern('rgba(11,42,85,0.05)')}, #ffffff`}>
      <svg viewBox="0 0 1414 1000" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M1414 0 H1000 C1180 80 1300 260 1414 520Z" fill="#0b2a55" /><path d="M960 0 C1180 90 1310 300 1414 600 V560 C1300 270 1170 80 1000 0Z" fill="#c9a227" />
        <path d="M0 1000 H420 C230 930 100 760 0 480Z" fill="#0b2a55" /><path d="M0 420 C100 720 240 920 460 1000 H420 C230 930 100 760 0 470Z" fill="#c9a227" />
      </svg>
      <div className="absolute" style={{ left: '4cqw', top: '3cqw' }}><Logo src={p.logo} school={p.school} size={10} /></div>
      <div className="absolute" style={{ right: '7cqw', top: '4cqw' }}><Seal text="SEAL" size={10} /></div>
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: '3.5cqw' }}>
        <div className="font-bold uppercase" style={{ ...F.bold, color: '#5c8a1d', fontSize: '3cqw' }}>{p.school}</div>
        <div style={{ ...F.bold, color: '#0b2a55', fontSize: '8.5cqw', lineHeight: 1, fontWeight: 700, textShadow: '0.3cqw 0.3cqw 0 #c9a227' }}>{p.heading.toUpperCase()}</div>
        <div style={{ ...F.sans, color: '#a8841a', fontSize: '2.8cqw', letterSpacing: '0.6cqw', fontWeight: 600 }}>OF {p.kind}</div>
        <div className="mt-[1cqw] flex" style={{ width: '40cqw' }}><span className="flex-1" style={{ borderTop: '0.4cqw solid #0b2a55' }} /><span className="flex-1" style={{ borderTop: '0.4cqw solid #e8d38a' }} /><span className="flex-1" style={{ borderTop: '0.4cqw solid #0b2a55' }} /></div>
        <div className="mt-[2cqw] font-semibold uppercase" style={{ ...F.bold, color: '#0b2a55', fontSize: '2.4cqw' }}>This certificate is proudly presented to</div>
        <div style={{ ...F.script, color: '#0b2a55', fontSize: '6cqw', lineHeight: 1.3 }}>{p.name}</div>
        {p.subtitle && <div style={{ ...F.sans, color: '#a8841a', fontSize: '1.8cqw', fontWeight: 600 }}>{p.subtitle}</div>}
        <p className="mt-[1cqw] text-justify" style={{ ...F.italic, width: '68cqw', fontSize: '1.9cqw', lineHeight: 1.35 }}>{p.body}</p>
      </div>
      <div className="absolute" style={{ left: '5cqw', bottom: '6cqw' }}><Seal text={p.award ?? 'AWARD'} size={11} color="#d4af37" dark="#b3121b" /></div>
      <div className="absolute flex justify-between" style={{ left: '30cqw', right: '10cqw', bottom: '5cqw' }}><Sign label={p.signerTitle} value={p.signer} color="#0b2a55" line="#0b2a55" /><Sign label="Date" value={p.date} color="#0b2a55" line="#0b2a55" /></div>
    </Page>
  );
}

function BlueRibbon(p: CertProps) {
  const stripes = (side: 'left' | 'right') => (
    <div className="absolute inset-y-0 overflow-hidden" style={{ [side]: 0, width: '9cqw', background: '#0b1f3a' }}>
      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="absolute" style={{ [side]: '-3cqw', top: `${i * 12 - 4}cqw`, width: '14cqw', height: '5cqw', background: `linear-gradient(90deg, #1c4f8f, #6fa5dc)`, transform: `skewY(${side === 'left' ? -35 : 35}deg)` }} />)}
    </div>
  );
  return (
    <Page bg={`${waves('rgba(11,31,58,0.04)')}, #ffffff`}>
      {stripes('left')}{stripes('right')}
      <div className="absolute" style={{ left: '12cqw', top: '3cqw' }}><Logo src={p.logo} school={p.school} size={11} /></div>
      <div className="absolute text-right text-white" style={{ right: '9cqw', top: '5cqw', width: '48cqw', padding: '1cqw 3cqw', background: 'linear-gradient(90deg, transparent 0, #0b2a55 18%)', clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0 100%)' }}>
        <div style={{ ...F.bold, fontSize: '6cqw', lineHeight: 1, fontWeight: 700 }}>{p.heading.toUpperCase()}</div><div style={{ ...F.sans, color: '#7cc8f0', fontSize: '2.5cqw' }}>OF {p.kind}</div>
      </div>
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: '22cqw' }}>
        <div className="font-semibold uppercase" style={{ ...F.sans, fontSize: '2.2cqw' }}>This certificate is proudly presented to</div>
        <div style={{ ...F.bold, color: '#0b2a55', fontSize: '6.5cqw', lineHeight: 1.15, fontWeight: 700 }}>{p.name.toUpperCase()}</div>
        {p.subtitle && <div style={{ ...F.bold, color: '#1b9ad6', fontSize: '3cqw' }}>{p.subtitle.toUpperCase()}</div>}
        <div className="relative my-[1cqw]" style={{ width: '40cqw', borderTop: '0.3cqw solid #1b9ad6' }}>{[0, 50, 100].map(l => <span key={l} className="absolute rounded-full" style={{ left: `${l}%`, top: '-0.9cqw', width: '1.5cqw', height: '1.5cqw', marginLeft: '-0.75cqw', background: '#1b9ad6' }} />)}</div>
        <p className="text-justify" style={{ ...F.serif, width: '60cqw', fontSize: '1.6cqw', lineHeight: 1.35 }}>{p.body}</p>
      </div>
      <div className="absolute" style={{ left: '12cqw', bottom: '4cqw' }}><Seal text={p.award ?? 'AWARD'} size={11} ribbon="#1b3f86" /></div>
      <div className="absolute flex justify-between" style={{ left: '32cqw', right: '18cqw', bottom: '6cqw' }}><Sign label="Date" value={p.date} line="#1b9ad6" /><Sign label={p.signerTitle} value={p.signer} color="#0b2a55" line="#1b9ad6" /></div>
    </Page>
  );
}

function Flourish({ style }: { style: CSSProperties }) {
  return (
    <svg viewBox="0 0 200 200" className="absolute" style={style} fill="none" stroke="#c9a227" strokeWidth="4" strokeLinecap="round">
      <path d="M10 190 C10 90 60 30 190 10" /><path d="M30 190 C40 120 80 70 150 50 C120 80 120 110 150 120 C120 140 90 120 100 90" />
      <path d="M10 150 C40 140 60 110 50 80 C80 100 70 140 40 160" /><circle cx="150" cy="120" r="10" /><circle cx="50" cy="80" r="8" /><path d="M60 40 C80 20 110 20 120 40 C100 35 80 45 75 60" />
    </svg>
  );
}

function Filigree(p: CertProps) {
  return (
    <Page bg="#fffdf7">
      <div className="absolute" style={{ inset: '3cqw', border: '0.3cqw solid #c9a227' }} /><div className="absolute" style={{ inset: '4cqw', border: '0.12cqw solid #c9a227' }} />
      <Flourish style={{ left: '1cqw', top: '1cqw', width: '17cqw', transform: 'scaleY(-1)' }} /><Flourish style={{ right: '1cqw', top: '1cqw', width: '17cqw', transform: 'scale(-1,-1)' }} />
      <Flourish style={{ left: '1cqw', bottom: '1cqw', width: '17cqw' }} /><Flourish style={{ right: '1cqw', bottom: '1cqw', width: '17cqw', transform: 'scaleX(-1)' }} />
      {['top', 'bottom'].map(s => <div key={s} className="absolute left-1/2 rotate-45" style={{ [s]: '2.2cqw', width: '2cqw', height: '2cqw', marginLeft: '-1cqw', background: '#c9a227' }} />)}
      <div className="absolute flex w-full items-center justify-center gap-[3cqw]" style={{ top: '7cqw' }}>
        <Logo src={p.logo} school={p.school} size={11} />
        <div className="text-center" style={{ ...F.serif, color: '#2a1a12' }}><div style={{ fontSize: '8cqw', lineHeight: 1, fontWeight: 800, letterSpacing: '0.3cqw' }}>{p.heading.toUpperCase()}</div><div style={{ fontSize: '3.6cqw', fontWeight: 700 }}>OF {p.kind}</div></div>
        <Seal text="SEAL" size={10} dark="#0f6b3a" />
      </div>
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: '30cqw' }}>
        <div className="font-semibold uppercase" style={{ ...F.sans, fontSize: '2.2cqw', color: '#333' }}>This certificate is proudly presented to</div>
        <div style={{ ...F.script, fontSize: '6cqw', lineHeight: 1.4, color: '#7a5a10' }}>{p.name}</div>
        <div className="flex items-center" style={{ width: '50cqw' }}><span className="rounded-full bg-black" style={{ width: '1cqw', height: '1cqw' }} /><span className="flex-1" style={{ borderTop: '0.25cqw solid #111' }} /><span className="rounded-full bg-black" style={{ width: '1cqw', height: '1cqw' }} /></div>
        <p className="mt-[1.5cqw]" style={{ ...F.serif, width: '60cqw', fontSize: '1.6cqw', lineHeight: 1.4 }}>{p.body}</p>
      </div>
      <div className="absolute flex justify-between" style={{ left: '20cqw', right: '20cqw', bottom: '7cqw' }}><Sign label={p.signerTitle} value={p.signer} /><Sign label="Date" value={p.date} /></div>
    </Page>
  );
}

function Geometric(p: CertProps) {
  return (
    <Page bg="#fde97a">
      <div className="absolute" style={{ inset: '3cqw 4cqw', background: '#ebebeb' }} />
      <div className="absolute" style={{ left: 0, top: 0, width: '14cqw', height: '9cqw', background: '#93c13e', clipPath: 'polygon(0 0,100% 0,0 100%)' }} />
      <div className="absolute" style={{ right: 0, bottom: 0, width: '26cqw', height: '18cqw', background: '#1d2b5c', clipPath: 'polygon(100% 0,100% 100%,0 100%)' }} />
      <div className="absolute" style={{ right: 0, bottom: 0, width: '14cqw', height: '10cqw', background: '#93c13e', clipPath: 'polygon(100% 0,100% 100%,0 100%)' }} />
      <div className="absolute" style={{ left: 0, bottom: 0, width: '18cqw', height: '4cqw', background: '#1d2b5c' }} />
      <div className="absolute flex gap-[0.6cqw]" style={{ left: '50cqw', top: 0 }}>{['#e91e8c', '#1d2b5c', '#e91e8c', '#1d2b5c'].map((c, i) => <span key={i} style={{ width: '1.2cqw', height: '3cqw', background: c }} />)}</div>
      <div className="absolute" style={{ left: '7cqw', top: '7cqw' }}><Seal text="SEAL" size={10} ribbon="#1b3f86" /></div>
      <div className="absolute text-center" style={{ right: '7cqw', top: '7cqw' }}><Logo src={p.logo} school={p.school} size={10} /></div>
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: '4.5cqw' }}>
        <div style={{ ...F.bold, color: '#6f9a1e', fontSize: '3.4cqw', fontWeight: 700 }}>{p.school.toUpperCase()}</div>
        <div style={{ ...F.bold, color: '#1d1b4f', fontSize: '8.5cqw', lineHeight: 1, fontWeight: 700 }}>{p.heading.toUpperCase()}</div>
        <div className="mt-[0.5cqw] text-white" style={{ ...F.sans, background: '#93c13e', fontSize: '2.6cqw', letterSpacing: '0.8cqw', padding: '0.3cqw 2.5cqw' }}>OF {p.kind}</div>
        <div className="mt-[1.5cqw] flex" style={{ width: '40cqw' }}>{['#1d2b5c', '#93c13e', '#1d2b5c', '#93c13e', '#1d2b5c'].map((c, i) => <span key={i} className="flex-1" style={{ borderTop: `0.4cqw solid ${c}` }} />)}</div>
        <div className="mt-[2cqw] font-semibold uppercase" style={{ ...F.bold, color: '#1d2b5c', fontSize: '2.8cqw' }}>This certificate is presented to</div>
        <div style={{ ...F.script, fontSize: '5.5cqw', lineHeight: 1.3, color: '#1d1b4f' }}>{p.name}</div>
        <div style={{ width: '46cqw', borderTop: '0.3cqw solid #111' }} />
        <p className="mt-[1cqw]" style={{ ...F.italic, width: '72cqw', fontSize: '2cqw', lineHeight: 1.3 }}>{p.body}</p>
      </div>
      <div className="absolute flex justify-between" style={{ left: '12cqw', right: '22cqw', bottom: '6cqw' }}><Sign label="Date" value={p.date} /><Sign label={p.signerTitle} value={p.signer} /></div>
    </Page>
  );
}

const MAP: Record<CertDesign, (p: CertProps) => ReactElement> = { crimson: Crimson, emerald: Emerald, navygold: NavyGold, blueribbon: BlueRibbon, filigree: Filigree, geometric: Geometric };
export function Certificate({ design, ...p }: CertProps & { design: CertDesign }) {
  const C = MAP[design] ?? Crimson;
  return <div className="break-after-page break-inside-avoid"><C {...p} /></div>;
}
