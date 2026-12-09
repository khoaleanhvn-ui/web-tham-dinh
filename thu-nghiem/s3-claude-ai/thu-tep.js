// Phép thử S3 – đọc .docx bằng JSZip (nạp dạng UMD qua thẻ script) và đếm đoạn trong word/document.xml.
// Chỉ đếm thô số thẻ w:p (không phải quy tắc đánh số đoạn của bản chính).

export function CoJsZip() {
  return typeof window.JSZip === 'function';
}

/** @param {ArrayBuffer} nhiPhan */
export async function DemDoan(nhiPhan) {
  const zip = await window.JSZip.loadAsync(nhiPhan);
  const tep = zip.file('word/document.xml');
  if (!tep) throw new Error('Không có word/document.xml – không phải tệp .docx');
  const xml = await tep.async('string');
  const tai = new DOMParser().parseFromString(xml, 'application/xml');
  if (tai.getElementsByTagName('parsererror').length) throw new Error('XML hỏng');
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const cacDoan = [...tai.getElementsByTagNameNS(W, 'p')];
  const coChu = cacDoan.filter((p) => [...p.getElementsByTagNameNS(W, 't')].some((t) => t.textContent.trim()));
  return { soPhan: Object.keys(zip.files).length, soDoan: cacDoan.length, soDoanCoChu: coChu.length };
}
