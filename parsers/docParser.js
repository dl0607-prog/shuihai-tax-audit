/** PDF / Word 解析器 */
const { scanRows } = require('./rowScanner');

// pdf-parse 1.1.1 的 index.js 在非 require 环境下会读测试文件，故直接引 lib 内部模块
function parsePdf(buffer) {
  const pdfParse = require('pdf-parse/lib/pdf-parse.js');
  return pdfParse(buffer).then(pdf => {
    // 按行拆分后按空白切分为"伪单元格"，科目名与数值通常分开
    const rows = pdf.text.split(/\r?\n/).map(line =>
      line.trim().split(/\s{1,}/).map(s => s.trim())
    );
    return scanRows(rows);
  });
}

function parseDocx(buffer) {
  const mammoth = require('mammoth');
  return mammoth.convertToHtml({ buffer }).then(result => {
    const rows = [];
    // 提取表格行
    const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/g;
    let m;
    while ((m = trRe.exec(result.value)) !== null) {
      const cells = [];
      const tdRe = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g;
      let c;
      while ((c = tdRe.exec(m[1])) !== null) {
        cells.push(c[1].replace(/<[^>]+>/g, '').trim());
      }
      rows.push(cells);
    }
    // 提取普通段落（形如 "货币资金           1,234,567"）
    result.value.replace(/<(p|h\d)[^>]*>([\s\S]*?)<\/\1>/g, (_, tag, inner) => {
      const txt = inner.replace(/<[^>]+>/g, '').trim();
      if (txt) rows.push(txt.split(/\s{2,}|\t/));
      return '';
    });
    return scanRows(rows);
  });
}

module.exports = { parsePdf, parseDocx };
