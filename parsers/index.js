/** 解析入口：根据文件类型分发 */
const path = require('path');
const { parseExcel, parseCsv } = require('./officeParser');
const { parsePdf, parseDocx } = require('./docParser');

async function parseFile(buffer, fileName) {
  const ext = path.extname(fileName || '').toLowerCase();
  if (ext === '.xlsx' || ext === '.xls' || ext === '.xlsm') {
    return parseExcel(buffer);
  }
  if (ext === '.csv') {
    let text = buffer.toString('utf8');
    // 简易乱码检测（UTF-8 解出替换符则退回 latin1，数值与 ASCII 科目码仍可读）
    if (text.includes('\uFFFD')) text = buffer.toString('latin1');
    return parseCsv(text);
  }
  if (ext === '.pdf') return parsePdf(buffer);
  if (ext === '.docx' || ext === '.doc') return parseDocx(buffer);
  throw new Error(`不支持的文件格式：${ext || '(未知)'}，支持 .xlsx / .xls / .csv / .pdf / .docx`);
}

module.exports = { parseFile };
