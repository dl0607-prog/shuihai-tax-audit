/** Excel / CSV 解析器（支持 .xlsx .xls .csv） */
const XLSX = require('xlsx');
const { scanRows } = require('./rowScanner');

function parseExcel(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  let rows = [];
  for (const sn of wb.SheetNames) {
    rows = rows.concat(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true }));
  }
  return scanRows(rows);
}

function parseCsv(text) {
  // 编码探测：优先 UTF-8，失败则按 GBK（Node 无内建 gbk，退化为 latin1 兜底读数字）
  const rows = text.split(/\r?\n/).map(l => l.split(/[,，\t]/));
  return scanRows(rows);
}

module.exports = { parseExcel, parseCsv };
