import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { bulkAdmit, type StudentInput } from '../../lib/students.functions';
import { structureQuery } from '../../lib/queries';

const HEADERS = ['Full Name', 'Class', 'Section', 'Gender', 'Date of Birth (YYYY-MM-DD)', 'Guardian Name', 'Guardian Phone', 'Family Code'];

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell.trim()); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell.trim()); if (row.some(c => c)) rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell.trim()); if (row.some(c => c)) rows.push(row);
  return rows;
}

type Parsed = { input: StudentInput; error: string | null; raw: string[] };

export function BulkImport() {
  const { data: st } = useQuery(structureQuery);
  const [rows, setRows] = useState<Parsed[]>([]);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => bulkAdmit({ data: { rows: rows.filter(r => !r.error).map(r => r.input) } }),
    onSuccess: async r => { toast.success(`${r.count} students admitted`); setRows([]); await qc.invalidateQueries({ queryKey: ['students'] }); qc.invalidateQueries({ queryKey: ['structure'] }); },
    onError: e => toast.error(e.message),
  });
  const onFile = async (f?: File) => {
    if (!f || !st) return;
    const data = parseCsv(await f.text()).slice(1);
    setRows(data.map(c => {
      const cls = st.classes.find(x => x.name.toLowerCase() === (c[1] ?? '').toLowerCase());
      const sec = st.sections.find(s => s.classId === cls?.id && s.name.toLowerCase() === (c[2] || 'A').toLowerCase());
      const gender = (c[3] ?? '').toLowerCase().startsWith('m') ? 'Male' : 'Female';
      const dob = /^\d{4}-\d{2}-\d{2}$/.test(c[4] ?? '') ? c[4] : null;
      const input: StudentInput = { fullName: c[0] ?? '', sectionId: sec?.id ?? '', gender, dateOfBirth: dob, guardianName: c[5] ?? '', guardianPhone: c[6] ?? '', familyCode: c[7] ?? '', address: '', feeDiscount: 0, emergencyName: '', emergencyPhone: '', academicYear: '', studentEmail: '', guardianEmail: '' };
      const error = input.fullName.length < 2 ? 'Missing name' : !sec ? `Unknown class/section "${c[1]} ${c[2] ?? ''}"` : input.guardianName.length < 2 ? 'Missing guardian' : input.guardianPhone.length < 7 ? 'Bad phone' : null;
      return { input, error, raw: c };
    }));
  };
  const template = () => {
    const blob = new Blob([HEADERS.join(',') + '\nAmina Otieno,One,A,Female,2019-03-12,Grace Otieno,+254712345678,FAM-120\n'], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'students-template.csv'; a.click();
  };
  const ok = rows.filter(r => !r.error).length;
  return (
    <div className="space-y-4 rounded-lg border bg-card p-5 shadow-sm">
      <p className="text-sm text-muted-foreground">Upload a CSV with these columns: {HEADERS.join(', ')}. Export from Excel or Google Sheets as CSV.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={template}><Download className="mr-1.5 h-4 w-4" />Download template</Button>
        <Button asChild><label className="cursor-pointer"><Upload className="mr-1.5 h-4 w-4" />Choose CSV file<input type="file" accept=".csv,text/csv" className="hidden" onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }} /></label></Button>
      </div>
      {rows.length > 0 && (
        <>
          <div className="max-h-96 overflow-auto rounded-md border text-sm">
            <table className="w-full">
              <thead className="sticky top-0 bg-primary text-primary-foreground"><tr>{['Name', 'Class', 'Guardian', 'Phone', 'Check'].map(h => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={i} className="border-t"><td className="px-3 py-1.5">{r.raw[0]}</td><td className="px-3 py-1.5">{r.raw[1]} {r.raw[2]}</td><td className="px-3 py-1.5">{r.raw[5]}</td><td className="px-3 py-1.5">{r.raw[6]}</td>
                  <td className="px-3 py-1.5">{r.error ? <span className="text-destructive">{r.error}</span> : <span className="text-tile-green">Ready</span>}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{ok} ready · {rows.length - ok} with problems (skipped)</span>
            <Button disabled={!ok || save.isPending} onClick={() => save.mutate()}>Admit {ok} students</Button>
          </div>
        </>
      )}
    </div>
  );
}
