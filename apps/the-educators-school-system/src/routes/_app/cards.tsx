import { useEffect, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { IdCard, ImagePlus, Loader2, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Skeleton } from '@project/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { Empty, PageHeader } from '../../components/kit';
import { ModuleManager, moduleQuery } from '../../components/ModuleManager';
import { Certificate, CERT_DESIGNS, type CertDesign } from '../../components/cards/CertificateDesigns';
import { IdCardPair } from '../../components/cards/IdCardDesign';
import { P2CertificateDesigner, P2FormalCertificates, P2IdCardDesigner, P2SimpleCards } from '../../components/cards/P2Designs';
import { IssuedHistory } from '../../components/cards/IssuedHistory';
import { getCardPeople } from '../../lib/ops.functions';
import { structureQuery } from '../../lib/queries';
import { dateLabel, todayIso } from '../../lib/util';
import { useRole } from '../../lib/useRole';

export const Route = createFileRoute('/_app/cards')({
  head: () => ({ meta: [{ title: 'ID Cards & Certificates | The Educators' }] }),
  component: Cards,
});

type Kind = 'Student' | 'Staff';
type Brand = { logo: string; signer: string; signerTitle: string; address: string; phone: string };
const BRAND_KEY = 'cards-brand';

function useBrand() {
  const [brand, setBrand] = useState<Brand>({ logo: '', signer: '', signerTitle: 'Head of School', address: '', phone: '' });
  useEffect(() => { try { const b = localStorage.getItem(BRAND_KEY); if (b) setBrand(x => ({ ...x, ...JSON.parse(b) })); } catch { /* ignore */ } }, []);
  const update = (patch: Partial<Brand>) => setBrand(b => { const n = { ...b, ...patch }; localStorage.setItem(BRAND_KEY, JSON.stringify(n)); return n; });
  return [brand, update] as const;
}

function usePeople(kind: Kind, sectionId: string) {
  return useQuery({ queryKey: ['cards', kind, sectionId], queryFn: () => getCardPeople({ data: { kind, sectionId: sectionId || undefined } }), enabled: kind === 'Staff' || !!sectionId });
}

function BrandBar({ brand, update }: { brand: Brand; update: (p: Partial<Brand>) => void }) {
  const { upload, isUploading } = useUpload();
  const onFile = async (f?: File) => {
    if (!f) return;
    try { const { url } = await upload(f); update({ logo: url }); toast.success('Logo saved'); } catch { toast.error('Logo upload failed'); }
  };
  return (
    <div className="no-print flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">
      <label className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted">
        {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : brand.logo ? <img src={brand.logo} alt="" className="h-6 w-6 rounded-full object-contain" /> : <ImagePlus className="h-4 w-4" />}
        {brand.logo ? 'Change school logo' : 'Upload school logo'}
        <input type="file" accept="image/*" className="hidden" onChange={e => onFile(e.target.files?.[0])} />
      </label>
      <div className="space-y-1.5"><Label>Signed by</Label><Input className="w-48" value={brand.signer} placeholder="e.g. Tamirat Gosa" onChange={e => update({ signer: e.target.value })} /></div>
      <div className="space-y-1.5"><Label>Signer title</Label><Input className="w-48" value={brand.signerTitle} onChange={e => update({ signerTitle: e.target.value })} /></div>
      <div className="space-y-1.5"><Label>School address</Label><Input className="w-56" value={brand.address} onChange={e => update({ address: e.target.value })} /></div>
      <div className="space-y-1.5"><Label>School phone</Label><Input className="w-40" value={brand.phone} onChange={e => update({ phone: e.target.value })} /></div>
    </div>
  );
}

function Pickers({ kind, setKind, sectionId, setSection, fixed }: { kind: Kind; setKind: (k: Kind) => void; sectionId: string; setSection: (s: string) => void; fixed?: boolean }) {
  const { data: st } = useQuery(structureQuery);
  return (
    <>
      {!fixed && <div className="space-y-1.5"><Label>For</Label>
        <Select value={kind} onValueChange={v => setKind(v as Kind)}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="Student">Students</SelectItem><SelectItem value="Staff">Staff</SelectItem></SelectContent></Select></div>}
      {kind === 'Student' && <div className="space-y-1.5"><Label>Section</Label>
        <Select value={sectionId || undefined} onValueChange={setSection}><SelectTrigger className="w-48"><SelectValue placeholder="Choose section" /></SelectTrigger>
          <SelectContent>{st?.sections.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent></Select></div>}
    </>
  );
}

function IdCards({ brand }: { brand: Brand }) {
  const { school, session } = useRole();
  const [kind, setKind] = useState<Kind>('Student');
  const [sectionId, setSection] = useState('');
  const { data, isLoading } = usePeople(kind, sectionId);
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-end justify-between gap-3"><div className="flex flex-wrap items-end gap-3"><Pickers {...{ kind, setKind, sectionId, setSection }} /></div>
        <Button disabled={!data?.length} onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print cards (front & back)</Button></div>
      {isLoading ? <Skeleton className="h-96" /> : !data?.length ? <Empty text={kind === 'Student' ? 'Choose a section to see its cards.' : 'No staff found.'} /> : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 print:grid-cols-2">
          {data.map(p => <IdCardPair key={p.id} p={{ ...p, extra: p.extra ? dateLabel(p.extra) : null }} kind={kind} school={school} session={session} logo={brand.logo || null} signer={brand.signer} />)}
        </div>
      )}
    </div>
  );
}

const KINDS = ['APPRECIATION', 'PARTICIPATION', 'ACHIEVEMENT', 'EXCELLENCE', 'COMPLETION', 'MERIT'];

function Certificates({ brand }: { brand: Brand }) {
  const { school } = useRole();
  const { data: templates = [] } = useQuery(moduleQuery('certificates'));
  const [tplId, setTpl] = useState('');
  const [design, setDesign] = useState<CertDesign>('crimson');
  const [certKind, setCertKind] = useState('APPRECIATION');
  const [subtitle, setSubtitle] = useState('');
  const [award, setAward] = useState('BEST AWARD');
  const tpl = templates.find(t => t.id === tplId);
  const kind = (tpl?.for as Kind) ?? 'Student';
  const [sectionId, setSection] = useState('');
  const { data: people } = usePeople(kind, sectionId);
  const [personId, setPerson] = useState('all');
  const list = (people ?? []).filter(p => personId === 'all' || p.id === personId);
  const fill = (s: string, p: { name: string; code: string; sub: string }) => s.replace(/\{name\}/g, p.name).replace(/\{admissionNumber\}/g, p.code).replace(/\{class\}/g, p.sub).replace(/\{role\}/g, p.sub).replace(/\{date\}/g, dateLabel(todayIso())).replace(/\{school\}/g, school);
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-end gap-3">
        <div className="space-y-1.5"><Label>Template (wording)</Label>
          <Select value={tplId || undefined} onValueChange={setTpl}><SelectTrigger className="w-52"><SelectValue placeholder="Choose template" /></SelectTrigger>
            <SelectContent>{templates.map(t => <SelectItem key={t.id} value={t.id}>{String(t.templateName)}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Design</Label>
          <Select value={design} onValueChange={v => setDesign(v as CertDesign)}><SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>{CERT_DESIGNS.map(d => <SelectItem key={d.id} value={d.id}>{d.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Certificate of</Label>
          <Select value={certKind} onValueChange={setCertKind}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>{KINDS.map(k => <SelectItem key={k} value={k}>{k[0] + k.slice(1).toLowerCase()}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Line under name</Label><Input className="w-56" value={subtitle} placeholder="e.g. For Outstanding Performance" onChange={e => setSubtitle(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Badge text</Label><Input className="w-32" value={award} onChange={e => setAward(e.target.value)} /></div>
        {tpl && kind === 'Student' && <Pickers fixed kind={kind} setKind={() => {}} sectionId={sectionId} setSection={setSection} />}
        {!!people?.length && <div className="space-y-1.5"><Label>Person</Label>
          <Select value={personId} onValueChange={setPerson}><SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">Everyone listed</SelectItem>{people.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>}
        <Button disabled={!tpl || !list.length} onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print certificates</Button>
      </div>
      {!tpl ? (
        <div className="no-print space-y-2">
          <p className="text-sm text-muted-foreground">Preview of the chosen design — create a template below to fill in real names.</p>
          <Certificate design={design} heading="Certificate" kind={certKind} name="Amina Otieno" subtitle={subtitle || 'For Exceptional Dedication'} award={award} body="In recognition of outstanding effort, discipline and commitment throughout the academic year. Your hard work is an inspiration to your classmates and teachers." date={dateLabel(todayIso())} school={school} signer={brand.signer} signerTitle={brand.signerTitle} logo={brand.logo || null} />
        </div>
      ) : (
        <div className="space-y-6">{list.map(p => (
          <Certificate key={p.id} design={design} heading={String(tpl.heading || 'Certificate')} kind={certKind} name={p.name} subtitle={subtitle ? fill(subtitle, p) : undefined} award={award}
            body={fill(String(tpl.body ?? ''), p)} date={dateLabel(todayIso())} school={school} signer={brand.signer} signerTitle={brand.signerTitle} logo={brand.logo || null} />
        ))}</div>
      )}
      <div className="no-print"><h3 className="mb-2 font-semibold">Certificate templates</h3><ModuleManager module="certificates" canEdit defaults={{ for: 'Student' }} /></div>
    </div>
  );
}

const ID_STYLES = [
  { id: 'classic', label: 'Classic front & back (Project 1)' },
  { id: 'designer', label: 'Designer QR cards — 3 styles (Project 2)' },
  { id: 'simple', label: 'Portrait / landscape barcode cards (Project 2)' },
] as const;
const CERT_STYLES = [
  { id: 'classic', label: 'Template certificates — 6 designs (Project 1)' },
  { id: 'designer', label: 'Designer certificates — 6 designs (Project 2)' },
  { id: 'formal', label: 'Leaving / character / birth certificates (Project 2)' },
] as const;

function StylePicker<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: readonly { id: T; label: string }[] }) {
  return (
    <div className="no-print mb-4 flex flex-wrap gap-2">
      {items.map(i => <Button key={i.id} size="sm" variant={value === i.id ? 'default' : 'outline'} onClick={() => onChange(i.id)}>{i.label}</Button>)}
    </div>
  );
}

function Cards() {
  const [brand, update] = useBrand();
  const { school, session } = useRole();
  const [idStyle, setIdStyle] = useState<(typeof ID_STYLES)[number]['id']>('classic');
  const [certStyle, setCertStyle] = useState<(typeof CERT_STYLES)[number]['id']>('classic');
  return (
    <div className="space-y-4">
      <PageHeader title="ID Cards & Certificates" icon={IdCard} />
      <BrandBar brand={brand} update={update} />
      <Tabs defaultValue="cards">
        <TabsList className="no-print mb-4 flex h-auto flex-wrap"><TabsTrigger value="cards">ID card printing</TabsTrigger><TabsTrigger value="certs">Certificates</TabsTrigger><TabsTrigger value="history">Issuance history & verification</TabsTrigger><TabsTrigger value="issued">Issued to students (portal)</TabsTrigger></TabsList>
        <TabsContent value="cards">
          <StylePicker<typeof idStyle> value={idStyle} onChange={setIdStyle} items={ID_STYLES} />
          {idStyle === 'classic' && <IdCards brand={brand} />}
          {idStyle === 'designer' && <P2IdCardDesigner school={school} brand={brand} session={session} />}
          {idStyle === 'simple' && <P2SimpleCards school={school} brand={brand} session={session} />}
        </TabsContent>
        <TabsContent value="certs">
          <StylePicker<typeof certStyle> value={certStyle} onChange={setCertStyle} items={CERT_STYLES} />
          {certStyle === 'classic' && <Certificates brand={brand} />}
          {certStyle === 'designer' && <P2CertificateDesigner school={school} brand={brand} />}
          {certStyle === 'formal' && <P2FormalCertificates school={school} brand={brand} session={session} />}
        </TabsContent>
        <TabsContent value="history"><IssuedHistory /></TabsContent>
        <TabsContent value="issued"><ModuleManager module="issuedCerts" canEdit /></TabsContent>
      </Tabs>
    </div>
  );
}
