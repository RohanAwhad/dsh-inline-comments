const stream = (data, fields = '') => `<< /Length ${data.length} ${fields} >>\nstream\n${data}\nendstream`;

function pdfBytes(pageStreams, resources, assets) {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', ...assets];
  const kids = [];
  for (const content of pageStreams) {
    const page = objects.length + 1;
    kids.push(`${page} 0 R`);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 360 240] /Resources ${resources} /Contents ${page + 1} 0 R >>`,
      stream(content),
    );
  }
  objects[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.join(' ')}] >>`;
  let pdf = '%PDF-1.4\n';
  const offsets = ['0000000000 65535 f \n'];
  for (const [index, body] of objects.entries()) {
    offsets.push(`${String(pdf.length).padStart(10, '0')} 00000 n \n`);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${offsets.length}\n${offsets.join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

/** One array of short ASCII text runs per page. Fonts alternate to emit real separate text spans. */
export function textPdf(pages = [['Choose ', 'second ', 'phrase now.']]) {
  if (!pages.length || pages.some((runs) => !runs.length)) throw new Error('Expected text runs on every page');
  const contents = pages.map((runs) => `BT 36 156 Td\n${runs.map((run, index) => {
    if (!/^[\x20-\x7e]+$/.test(run)) throw new Error('Expected nonempty printable ASCII PDF run');
    return `/F${1 + index % 2} 18 Tf (${run.replace(/[\\()]/g, '\\$&')}) Tj`;
  }).join('\n')}\nET`);
  return pdfBytes(contents, '<< /Font << /F1 3 0 R /F2 4 0 R >> >>', [
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ]);
}

/** One actual image XObject, no text operators/fonts/annotations. */
export function imageOnlyPdf() {
  return pdfBytes(['q 160 0 0 120 40 40 cm /Raster Do Q'], '<< /XObject << /Raster 3 0 R >> >>', [
    stream('ff000000ff000000ffffcc00>', '/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /ASCIIHexDecode'),
  ]);
}
