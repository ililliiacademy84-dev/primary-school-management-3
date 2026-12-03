// Project 2's ID card and certificate designs, wired to this app's student and staff records.
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import { Award, Printer } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { Checkbox } from '@project/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { getCardPeople } from '../../lib/ops.functions';
import { issueCertificates } from '../../lib/documents.functions';
import { structureQuery } from '../../lib/queries';
import { openPrint } from '../../lib/p2/print';
import { CERT_STYLES, ID_STYLES, certificatePagesHtml, idCardsHtml, type CertData, type CertStyle, type IdPerson, type IdStyle } from '../../lib/p2/designs';
import { certificateHtml, staffCardsHtml, studentCardsHtml, type CertKind, type School } from '../../lib/p2/templates';
import { Empty } from '../kit';

export type P2Brand = { logo: string; signer: string; signerTitle: string; address: string; phone: string };
const NL = String.fromCharCode(10);
const validTillDefault = () => `${new Date().getFullYear() + 1}-07-31`;

function Pick({ value, onChange, options, placeholder, className }: { value?: string; onChange: (v: string) => void; options: { id: string; name: string }[]; placeholder: string; className?: string }) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger className={cn('w-48', className)}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{options.map(o => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function useSections() {
  const { data } = useQuery(structureQuery);
  return (data?.sections ?? []).map(s => ({ id: s.id, name: s.label }));
}
function usePeople(kind: 'Student' | 'Staff', sectionId?: string) {
  return useQuery({ queryKey: ['cards', kind, sectionId ?? ''], queryFn: () => getCardPeople({ data: { kind, sectionId } }), enabled: kind === 'Staff' || !!sectionId });
}
const toSchool = (name: string, b: P2Brand): School => ({ name, address: b.address, phone: b.phone, logo: b.logo || null, currency: 'ETB' });
const verifyUrl = (c: string) => `${window.location.origin}/verify/${c}`;

function Frame({ html, height = 640 }: { html: string; height?: number }) {
  return <div className="overflow-auto rounded-xl bg-muted p-4"><iframe title="preview" srcDoc={`<html><body style="margin:0;background:#fff">${html}</body></html>`} className="w-full rounded-lg border-0 bg-white" style={{ height }} /></div>;
}

/** P2 "Designer ID cards": 3 front & back CR80 designs with QR codes. */
export function P2IdCardDesigner({ school, brand, session }: { school: string; brand: P2Brand; session: string }) {
  const sections = useSections();
  const [kind, setKind] = useState<'Student' | 'Staff'>('Student');
  const [style, setStyle] = useState<IdStyle>('navy');
  const [sectionId, setSection] = useState<string>();
  const [tagline, setTagline] = useState('Learning · Character · Excellence');
  const [validTill, setValid] = useState(validTillDefault());
  const { data } = usePeople(kind, sectionId);
  const [people, setPeople] = useState<IdPerson[]>([]);
  useEffect(() => {
    const base = (data ?? []).map(p => kind === 'Student'
      ? { name: p.name, title: p.sub || 'Student', badge: 'STUDENT', number: p.code, line1Label: 'CLASS', line1: p.sub, line2Label: 'GUARDIAN', line2: p.guardian || '—', photo: p.photo, phone: p.phone }
      : { name: p.name, title: p.sub, badge: 'STAFF', number: p.code, line1Label: 'DEPARTMENT', line1: p.specialization || p.sub, line2Label: 'JOINED', line2: p.enrolled || '—', photo: p.photo, phone: p.phone });
    let live = true;
    void Promise.all(base.map(async p => ({ ...p, qr: await QRCode.toDataURL(`${p.badge}:${p.number}:${p.name}`, { margin: 0, width: 240, color: { dark: '#0d1b2a' } }) }))).then(r => { if (live) setPeople(r); });
    return () => { live = false; };
  }, [data, kind]);
  const html = idCardsHtml(style, { name: school, address: brand.address, phone: brand.phone, logo: brand.logo || null, tagline, validTill }, people);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Pick value={kind} onChange={v => setKind(v as typeof kind)} placeholder="Type" options={[{ id: 'Student', name: 'Student cards' }, { id: 'Staff', name: 'Staff / teacher cards' }]} />
        {kind === 'Student' && <Pick value={sectionId} onChange={setSection} placeholder="Choose section" options={sections} />}
        <div className="flex gap-1">{ID_STYLES.map(s => (
          <button key={s.id} type="button" title={s.name} onClick={() => setStyle(s.id)} className={cn('flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs', style === s.id && 'ring-2 ring-primary')}>
            <span className="h-4 w-4 rounded-full" style={{ background: `linear-gradient(135deg,${s.dark} 50%,${s.accent} 50%)` }} />{s.name}</button>
        ))}</div>
        <Input className="w-56" value={tagline} onChange={e => setTagline(e.target.value)} placeholder="Tagline" />
        <Input className="w-36" type="date" value={validTill} onChange={e => setValid(e.target.value)} title="Valid till" />
        <Button className="ms-auto" disabled={!people.length} onClick={() => openPrint(`${kind} ID cards ${session}`, html)}><Printer className="me-2 h-4 w-4" />Print / PDF {people.length} cards</Button>
      </div>
      {people.length ? <Frame html={html} /> : <Empty text={kind === 'Student' ? 'Choose a section to see its cards.' : 'No staff found.'} />}
    </div>
  );
}

/** P2 "Student cards" (portrait / landscape with barcode) and "Staff cards". */
export function P2SimpleCards({ school, brand, session }: { school: string; brand: P2Brand; session: string }) {
  const sections = useSections();
  const [kind, setKind] = useState<'Student' | 'Staff'>('Student');
  const [sectionId, setSection] = useState<string>();
  const [layout, setLayout] = useState<'portrait' | 'landscape'>('portrait');
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const [validTill, setValid] = useState(validTillDefault());
  const { data = [] } = usePeople(kind, sectionId);
  const chosen = data.filter(p => !skip.has(p.id));
  const s = toSchool(school, brand);
  const html = kind === 'Student'
    ? studentCardsHtml(s, chosen.map(p => ({ name: p.name, number: p.code, className: p.sub, guardian: p.guardian, phone: p.phone, dob: p.dob, gender: p.gender, photo: p.photo })), layout, session, validTill)
    : staffCardsHtml(s, chosen.map(p => ({ name: p.name, number: p.code, role: p.sub, specialization: p.specialization, phone: p.phone, joined: p.enrolled, photo: p.photo })), session, validTill);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Pick value={kind} onChange={v => { setKind(v as typeof kind); setSkip(new Set()); }} placeholder="Type" options={[{ id: 'Student', name: 'Student cards' }, { id: 'Staff', name: 'Staff cards' }]} />
        {kind === 'Student' && <Pick value={sectionId} onChange={v => { setSection(v); setSkip(new Set()); }} placeholder="Choose section" options={sections} />}
        {kind === 'Student' && <Pick value={layout} onChange={v => setLayout(v as typeof layout)} placeholder="Design" options={[{ id: 'portrait', name: 'Design: Portrait' }, { id: 'landscape', name: 'Design: Landscape' }]} />}
        <Input className="w-36" type="date" value={validTill} onChange={e => setValid(e.target.value)} title="Valid till" />
        <Button className="ms-auto" disabled={!chosen.length} onClick={() => openPrint(`${kind} ID cards`, html)}><Printer className="me-2 h-4 w-4" />Print / PDF {chosen.length} cards</Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <div className="max-h-[600px] overflow-auto rounded-lg border bg-card p-3">
          <div className="mb-2 text-sm font-semibold">Include (single or bulk)</div>
          {data.map(p => <label key={p.id} className="flex items-center gap-2 py-1 text-sm"><Checkbox checked={!skip.has(p.id)} onCheckedChange={c => { const n = new Set(skip); if (c) n.delete(p.id); else n.add(p.id); setSkip(n); }} />{p.name}</label>)}
          {!data.length && <p className="text-sm text-muted-foreground">{kind === 'Student' ? 'Choose a section.' : 'No staff.'}</p>}
        </div>
        <div className="overflow-auto rounded-xl bg-muted p-4"><div className="rounded-lg bg-white p-4" dangerouslySetInnerHTML={{ __html: html }} /></div>
      </div>
    </div>
  );
}

const PRESETS: Record<'appreciation' | 'participation', Partial<CertData>> = {
  appreciation: { subtitle: 'of Appreciation', presented: 'This certificate is proudly presented to', headline: 'For Exceptional Service and Dedication',
    body: 'In recognition of your dedicated leadership, commitment and outstanding contribution to our school community. Your effort and example inspire everyone around you.',
    footnote: 'We extend our deepest gratitude for your inspiring service.', award: 'BEST AWARD' },
  participation: { subtitle: 'of Participation', presented: 'This certificate is proudly presented for honorable participation to', headline: '',
    body: 'This certificate recognizes active participation, engagement, dedication and commitment shown throughout the programme organised by the school.', footnote: '', award: '' },
};
type CertFields = Omit<CertData, 'style' | 'school' | 'logo' | 'seal' | 'name' | 'certNo'>;

/** P2 "Designer certificates": 6 A4 landscape designs, now numbered and QR-verifiable. */
export function P2CertificateDesigner({ school, brand }: { school: string; brand: P2Brand }) {
  const qc = useQueryClient();
  const sections = useSections();
  const [style, setStyle] = useState<CertStyle>('crimson');
  const [f, setF] = useState<CertFields>({ title: 'Certificate', role: '', date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), leftSign: brand.signerTitle, rightSign: brand.signer, ...PRESETS.appreciation } as CertFields);
  const [names, setNames] = useState('');
  const [sectionId, setSection] = useState<string>();
  const { data: sectionPeople } = usePeople('Student', sectionId);
  const set = (k: keyof CertFields) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const list = names.split(NL).map(n => n.trim()).filter(Boolean);
  const make = (name: string, certNo: string): CertData => ({ ...f, style, school, logo: brand.logo || null, seal: brand.logo || null, name, certNo });
  const preview = useMemo(() => certificatePagesHtml([make(list[0] ?? 'Recipient Name', 'No. PREVIEW')]), [f, style, brand, names]); // eslint-disable-line react-hooks/exhaustive-deps
  const issue = useMutation({
    mutationFn: () => issueCertificates({ data: { kind: 'designer', title: `${f.title} ${f.subtitle}`.trim(), design: style, recipients: list.map(name => ({ name })) } }),
    onSuccess: r => {
      openPrint('Certificates', certificatePagesHtml(r.map(c => make(c.name, `No. ${c.certNo} · Verify: ${verifyUrl(c.code)}`))));
      toast.success(`${r.length} certificate(s) issued`);
      return qc.invalidateQueries({ queryKey: ['issuedCertificates'] });
    },
    onError: e => toast.error(e.message),
  });
  const field = (k: keyof CertFields, label: string, area = false) => (
    <div className="space-y-1"><Label className="text-xs">{label}</Label>{area ? <Textarea rows={3} value={String(f[k] ?? '')} onChange={set(k)} /> : <Input value={String(f[k] ?? '')} onChange={set(k)} />}</div>
  );
  return (
    <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="grid grid-cols-2 gap-2">{CERT_STYLES.map(s => (
          <button key={s.id} type="button" onClick={() => setStyle(s.id)} className={cn('rounded-lg border p-2 text-left text-xs', style === s.id && 'ring-2 ring-primary')}>
            <div className="mb-1 flex h-5 overflow-hidden rounded">{s.swatch.map(c => <span key={c} className="flex-1" style={{ background: c }} />)}</div>{s.name}</button>
        ))}</div>
        <div className="flex gap-2">{(['appreciation', 'participation'] as const).map(p => <Button key={p} size="sm" variant="outline" onClick={() => setF({ ...f, ...PRESETS[p] } as CertFields)}>{p === 'appreciation' ? 'Appreciation text' : 'Participation text'}</Button>)}</div>
        {field('title', 'Title')}{field('subtitle', 'Subtitle')}{field('presented', 'Presented line')}{field('headline', 'Headline')}
        {field('body', 'Body text', true)}{field('footnote', 'Closing line')}
        <div className="grid grid-cols-2 gap-2">{field('date', 'Date')}{field('award', 'Badge text')}</div>
        <div className="grid grid-cols-2 gap-2">{field('leftSign', 'Signatory title')}{field('rightSign', 'Signatory name')}</div>
        {field('role', 'Role (e.g. Class Monitor)')}
        <div className="space-y-1"><Label className="text-xs">Recipients — one name per line</Label><Textarea rows={5} value={names} onChange={e => setNames(e.target.value)} /></div>
        <div className="flex gap-2">
          <Pick value={sectionId} onChange={setSection} placeholder="Pick a section…" className="flex-1" options={sections} />
          <Button variant="outline" disabled={!sectionPeople?.length} onClick={() => setNames([...list, ...(sectionPeople ?? []).map(p => p.name)].join(NL))}>Add all</Button>
        </div>
        <Button className="w-full" disabled={!list.length || issue.isPending} onClick={() => issue.mutate()}><Printer className="mr-2 h-4 w-4" />Issue & print {list.length} certificate{list.length === 1 ? '' : 's'}</Button>
      </div>
      <Frame html={preview} height={500} />
    </div>
  );
}

/** P2 formal certificates: school leaving, character and date of birth, numbered and verifiable. */
export function P2FormalCertificates({ school, brand, session }: { school: string; brand: P2Brand; session: string }) {
  const qc = useQueryClient();
  const sections = useSections();
  const [sectionId, setSection] = useState<string>();
  const { data = [] } = usePeople('Student', sectionId);
  const [studentId, setStudent] = useState<string>();
  const [kind, setKind] = useState<CertKind>('character');
  const st = data.find(p => p.id === studentId);
  const cert = st && { name: st.name, number: st.code, className: st.sub, guardian: st.guardian, phone: st.phone, dob: st.dob, gender: st.gender, photo: st.photo, enrolled: st.enrolled };
  const s = toSchool(school, brand);
  const TITLE = { leaving: 'School Leaving Certificate', character: 'Character Certificate', dob: 'Date of Birth Certificate' };
  const issue = useMutation({
    mutationFn: () => issueCertificates({ data: { kind, title: TITLE[kind], design: 'formal', recipients: [{ name: st!.name, studentId: st!.id }] } }),
    onSuccess: async r => {
      const qr = await QRCode.toDataURL(verifyUrl(r[0].code), { margin: 0, width: 160 });
      openPrint('Certificate', certificateHtml(s, kind, cert!, r[0].certNo, session) + `<div style="text-align:center;margin-top:-40mm;font:10px sans-serif"><img src="${qr}" style="width:22mm"><div>Scan to verify · ${r[0].code}</div></div>`);
      toast.success(`Certificate ${r[0].certNo} issued`);
      return qc.invalidateQueries({ queryKey: ['issuedCertificates'] });
    },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="space-y-1"><Label>Section</Label><Pick value={sectionId} onChange={v => { setSection(v); setStudent(undefined); }} placeholder="Choose section" className="w-full" options={sections} /></div>
        <div className="space-y-1"><Label>Student</Label><Pick value={studentId} onChange={setStudent} placeholder="Choose student" className="w-full" options={data.map(p => ({ id: p.id, name: `${p.name} · ${p.code}` }))} /></div>
        <div className="space-y-1"><Label>Certificate</Label><Pick value={kind} onChange={v => setKind(v as CertKind)} placeholder="Type" className="w-full" options={[{ id: 'leaving', name: 'School leaving / transfer' }, { id: 'character', name: 'Character' }, { id: 'dob', name: 'Date of birth' }]} /></div>
        <Button className="w-full" disabled={!st || issue.isPending} onClick={() => issue.mutate()}><Award className="me-2 h-4 w-4" />Issue & print</Button>
        <p className="text-xs text-muted-foreground">Each certificate gets the next number in sequence, a QR verification code, and is saved to the issuance history.</p>
      </div>
      <div className="overflow-auto rounded-xl bg-muted p-4">
        {cert ? <div className="-mb-[40%] origin-top scale-[0.6] rounded-lg bg-white" dangerouslySetInnerHTML={{ __html: certificateHtml(s, kind, cert, 'PREVIEW', session) }} /> : <Empty text="Choose a student to preview" />}
      </div>
    </div>
  );
}
