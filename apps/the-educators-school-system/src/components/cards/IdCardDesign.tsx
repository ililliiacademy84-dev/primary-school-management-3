import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { CalendarDays, Hash, MapPin, Phone } from 'lucide-react';
import { Logo } from './CertificateDesigns';

export type IdPerson = { id: string; name: string; code: string; sub: string; phone: string; photo: string | null; extra?: string | null };
type P = { p: IdPerson; kind: 'Student' | 'Staff'; school: string; session: string; logo?: string | null; signer: string };

const NAVY = '#0b2148', RED = '#d0202e';
const sans: CSSProperties = { fontFamily: "'Poppins', sans-serif" };
const circuit = `radial-gradient(circle at 20% 30%, rgba(255,255,255,.12) 0 2px, transparent 3px), radial-gradient(circle at 70% 60%, rgba(255,255,255,.12) 0 2px, transparent 3px), linear-gradient(90deg, transparent 49%, rgba(255,255,255,.06) 50%, transparent 51%), linear-gradient(0deg, transparent 49%, rgba(255,255,255,.06) 50%, transparent 51%)`;

function Card({ children }: { children: ReactNode }) {
  return <div className="relative aspect-[54/86] w-full overflow-hidden rounded-[4cqw] bg-white text-black shadow-lg ring-1 ring-black/10 [container-type:inline-size] print:shadow-none" style={sans}>
    <div className="absolute left-1/2 top-[2.5cqw] z-10 h-[3cqw] w-[18cqw] -translate-x-1/2 rounded-full bg-black/15" />{children}</div>;
}

function Front({ p, kind, school, session, logo }: P) {
  return (
    <Card>
      <div className="absolute inset-x-0 top-0" style={{ height: '62cqw', background: NAVY, backgroundImage: circuit, backgroundSize: '100% 100%, 100% 100%, 18cqw 18cqw, 18cqw 18cqw' }} />
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-x-0" style={{ top: '45cqw', height: '30cqw', width: '100%' }}>
        <path d="M0 18 Q50 -6 100 18 V40 H0Z" fill={RED} /><path d="M0 22 Q50 0 100 22 V40 H0Z" fill="#fff" />
      </svg>
      <div className="absolute flex items-center gap-[2.5cqw] text-white" style={{ left: '7cqw', right: '7cqw', top: '8cqw' }}>
        <Logo src={logo} school={school} size={13} ring="#fff" />
        <div className="min-w-0 leading-tight"><div className="truncate font-bold" style={{ fontSize: '5cqw' }}>{school}</div><div className="opacity-80" style={{ fontSize: '3.2cqw' }}>Official {kind} Identity Card</div>
          <div className="mt-[1cqw] flex gap-[1cqw]">{['#f5b700', RED, '#2f8fe0'].map(c => <span key={c} className="rounded-full" style={{ width: '2cqw', height: '2cqw', background: c }} />)}</div></div>
      </div>
      <div className="absolute" style={{ left: '7cqw', top: '27cqw' }}>
        <span className="absolute rotate-45" style={{ width: '7cqw', height: '7cqw', background: '#f5b700' }} /><span className="absolute rotate-45" style={{ left: '3cqw', top: '4cqw', width: '7cqw', height: '7cqw', background: RED, opacity: 0.9 }} />
      </div>
      <div className="absolute left-1/2 -translate-x-1/2 overflow-hidden rounded-full bg-white" style={{ top: '30cqw', width: '44cqw', height: '44cqw', border: `1.2cqw solid #fff`, boxShadow: `0 0 0 0.8cqw ${NAVY}` }}>
        {p.photo ? <img src={p.photo} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center bg-slate-100 font-bold" style={{ color: NAVY, fontSize: '14cqw' }}>{p.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</div>}
      </div>
      <div className="absolute inset-x-0 text-center" style={{ top: '80cqw' }}>
        <div className="truncate px-[5cqw] font-extrabold uppercase" style={{ color: NAVY, fontSize: '7cqw', lineHeight: 1.1 }}>{p.name}</div>
        <div className="font-semibold uppercase" style={{ color: RED, fontSize: '4.2cqw' }}>({p.sub || kind})</div>
        <div className="mx-auto my-[2.5cqw]" style={{ width: '76cqw', borderTop: `0.4cqw solid ${NAVY}` }} />
        <div className="mx-auto inline-block rounded-[1.5cqw] font-bold uppercase text-white" style={{ background: NAVY, fontSize: '4.6cqw', padding: '0.8cqw 6cqw', letterSpacing: '0.3cqw' }}>{kind}</div>
        <div className="mt-[1.5cqw] font-bold uppercase" style={{ color: NAVY, fontSize: '4.3cqw' }}>Session <span style={{ color: RED }}>{session}</span></div>
      </div>
      <div className="absolute flex items-center justify-around" style={{ left: '5cqw', right: '5cqw', top: '128cqw' }}>
        <Info icon={Hash} label={kind === 'Student' ? 'Adm. No' : 'Staff ID'} value={p.code || '—'} />
        <span style={{ height: '9cqw', borderLeft: '0.4cqw solid #ccc' }} />
        <Info icon={kind === 'Student' && p.extra ? CalendarDays : Phone} label={kind === 'Student' && p.extra ? 'Born' : 'Phone'} value={kind === 'Student' && p.extra ? p.extra : p.phone || '—'} />
      </div>
      <div className="absolute inset-x-0 bottom-0" style={{ height: '6cqw', background: NAVY, borderTop: `1cqw solid ${RED}` }} />
    </Card>
  );
}

function Info({ icon: I, label, value }: { icon: typeof Hash; label: string; value: string }) {
  return (
    <div className="flex items-center gap-[1.8cqw]">
      <span className="flex items-center justify-center rounded-full text-white" style={{ width: '8cqw', height: '8cqw', background: NAVY }}><I style={{ width: '4.5cqw', height: '4.5cqw' }} /></span>
      <div className="leading-tight"><div className="font-semibold uppercase" style={{ color: NAVY, fontSize: '2.8cqw' }}>{label}</div><div className="max-w-[28cqw] truncate font-bold" style={{ fontSize: '3.4cqw' }}>{value}</div></div>
    </div>
  );
}

function Back({ p, kind, school, logo, signer }: P) {
  const [qr, setQr] = useState('');
  useEffect(() => {
    const url = `${window.location.origin}/${kind === 'Student' ? `students/${p.id}` : 'staff'}?verify=${encodeURIComponent(p.code || p.id)}`;
    QRCode.toDataURL(url, { margin: 0, width: 360, color: { dark: '#0b2148', light: '#ffffff' } }).then(setQr).catch(() => setQr(''));
  }, [p.id, p.code, kind]);
  return (
    <Card>
      <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(135deg, #fff 0 6px, #f4f6fa 6px 7px)' }} />
      <div className="absolute rounded-b-[4cqw] text-center text-white" style={{ left: '12cqw', right: '12cqw', top: '9cqw', background: NAVY, padding: '4cqw 2cqw' }}>
        <div className="font-extrabold uppercase" style={{ fontSize: '5.4cqw', lineHeight: 1.1 }}>{school}</div><div className="uppercase opacity-80" style={{ fontSize: '3.2cqw' }}>{kind} identity card</div>
      </div>
      <div className="absolute left-1/2 -translate-x-1/2 rounded-[3cqw] bg-white" style={{ top: '35cqw', width: '50cqw', height: '50cqw', padding: '3cqw', border: `0.5cqw solid ${NAVY}` }}>
        {qr ? <img src={qr} alt="Verification QR code" className="h-full w-full" /> : <div className="h-full w-full animate-pulse bg-slate-100" />}
      </div>
      <p className="absolute text-center" style={{ left: '9cqw', right: '9cqw', top: '90cqw', fontSize: '3.4cqw', lineHeight: 1.4 }}>
        This card identifies the holder as {kind === 'Student' ? 'an enrolled student' : 'a staff member'} of {school}. If found, please return it to the school office.
      </p>
      <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: '110cqw' }}>
        <div className="flex items-center gap-[2cqw]"><Logo src={logo} school={school} size={9} ring={NAVY} /><div className="flex items-center gap-[1cqw]" style={{ fontSize: '3cqw', color: NAVY }}><MapPin style={{ width: '3.5cqw' }} />{p.phone && kind === 'Student' ? `Guardian: ${p.phone}` : school}</div></div>
      </div>
      <div className="absolute inset-x-0 bottom-0 rounded-t-[5cqw] text-center text-white" style={{ height: '24cqw', background: NAVY, paddingTop: '4cqw' }}>
        <div style={{ fontFamily: "'Great Vibes', cursive", fontSize: '7cqw', lineHeight: 1 }}>{signer || 'Principal'}</div>
        <div className="mx-auto mt-[1cqw]" style={{ width: '46cqw', borderTop: '0.3cqw solid rgba(255,255,255,.7)' }} /><div style={{ fontSize: '3.2cqw' }}>Authorized Signature</div>
      </div>
    </Card>
  );
}

export function IdCardPair(props: P) {
  return (
    <div className="grid break-inside-avoid grid-cols-2 gap-3">
      <Front {...props} /><Back {...props} />
    </div>
  );
}
