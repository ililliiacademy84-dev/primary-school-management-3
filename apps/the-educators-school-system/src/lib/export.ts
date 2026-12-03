export type Col = { key: string; label: string };
type Row = Record<string, string | number>;

const stamp = () => new Date().toISOString().slice(0, 10);
const download = (blob: Blob, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

export async function exportPdf(title: string, subtitle: string, columns: Col[], rows: Row[]) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(15);
  doc.text(title, 14, 16);
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(subtitle, 14, 22);
  autoTable(doc, {
    startY: 27,
    head: [columns.map(c => c.label)],
    body: rows.map(r => columns.map(c => String(r[c.key] ?? ''))),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [184, 16, 24] },
  });
  doc.save(`${title.replace(/\s+/g, '-').toLowerCase()}-${stamp()}.pdf`);
}

export async function exportExcel(title: string, sheets: { name: string; columns: Col[]; rows: Row[] }[]) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    ws.columns = s.columns.map(c => ({ header: c.label, key: c.key, width: Math.max(12, c.label.length + 4) }));
    ws.addRows(s.rows);
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB81018' } };
  }
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${title.replace(/\s+/g, '-').toLowerCase()}-${stamp()}.xlsx`);
}

export function exportCsv(title: string, columns: Col[], rows: Row[]) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [columns.map(c => esc(c.label)).join(','), ...rows.map(r => columns.map(c => esc(r[c.key])).join(','))].join('\n');
  download(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }), `${title.replace(/\s+/g, '-').toLowerCase()}-${stamp()}.csv`);
}
