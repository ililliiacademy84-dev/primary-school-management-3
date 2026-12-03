// Browser-only helpers: printing, PDF, Excel and CSV exports.

export function openPrint(title: string, body: string, extraCss = '') {
  const w = window.open('', '_blank', 'width=1000,height=800');
  if (!w) throw new Error('Allow pop-ups to print');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Cormorant+Garamond:wght@600;700&family=EB+Garamond:wght@400;600&family=Noto+Sans+Ethiopic:wght@400;700&display=swap" rel="stylesheet">
  <style>
    *{box-sizing:border-box} body{margin:0;font-family:'Plus Jakarta Sans','Noto Sans Ethiopic',sans-serif;color:#171717;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    @page{size:A4;margin:10mm} table{border-collapse:collapse;width:100%} .page{page-break-after:always} .page:last-child{page-break-after:auto}
    ${extraCss}
  </style></head><body>${body}<script>document.fonts.ready.then(()=>setTimeout(()=>window.print(),300))</script></body></html>`);
  w.document.close();
}

