/**
 * 科目关键词映射：财务报表行名 → 标准字段 key
 * 所有解析器共用（Excel / CSV / PDF / Word 均转成"行数组"后统一扫描）
 */
const KEYWORDS = {
  '货币资金': 'monetary', '应收账款': 'receivables', '存货': 'inventory',
  '流动资产合计': 'total_current_assets', '固定资产': 'fixed_assets',
  '资产总计': 'total_assets', '资产 总计': 'total_assets', '总资产': 'total_assets',
  '流动负债合计': 'total_current_liab', '负债合计': 'total_liabilities',
  '负债总计': 'total_liabilities', '所有者权益合计': 'equity', '股东权益合计': 'equity',
  '所有者权益（或股东权益）合计': 'equity',
  '营业收入': 'revenue', '营业成本': 'cost', '税金及附加': 'tax_surcharge',
  '销售费用': 'selling_exp', '管理费用': 'admin_exp', '财务费用': 'finance_exp',
  '研发费用': 'rd_exp', '利润总额': 'total_profit', '净利润': 'net_profit',
};
const SKIP_KEYS = ['负债和所有者权益'];

function cellNum(x) {
  if (typeof x === 'number') return isFinite(x) ? x : null;
  if (typeof x === 'string') {
    const s = x.replace(/[,，\s￥¥]/g, '').replace(/元$/, '');
    if (/^-?\d+(\.\d+)?$/.test(s) && s !== '') return parseFloat(s);
  }
  return null;
}

/**
 * 扫描行数组（rows: string[][]），提取标准科目数值
 * 策略：每行首列为科目名 → 取该行最右侧的非零数值（常见"期末余额"列），无则取任意数值
 * 返回 { fields: {key: value}, found: number, companyName }
 */
function scanRows(rows) {
  const fields = {};
  let found = 0, companyName = '';
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    const first = String(row[0] ?? '').trim();
    if (!first) continue;
    if (!companyName && /(公司名称|编制单位)/.test(first)) {
      const m = first.match(/[:：]\s*(.+)$/);
      if (m) companyName = m[1].trim();
      else if (row[1]) companyName = String(row[1]).trim();
      continue;
    }
    for (const [kw, key] of Object.entries(KEYWORDS)) {
      if (SKIP_KEYS.some(s => first.includes(s))) break;
      if (first === kw || (first.length < 16 && first.includes(kw) && kw.length >= 4)) {
        let v = null;
        for (let i = row.length - 1; i > 0; i--) {
          const n = cellNum(row[i]);
          if (n !== null && n !== 0) { v = n; break; }
        }
        if (v === null) {
          for (let i = row.length - 1; i > 0; i--) {
            const n = cellNum(row[i]);
            if (n !== null) { v = n; break; }
          }
        }
        if (v !== null && !(key in fields)) { fields[key] = v; found++; }
        break;
      }
    }
  }
  return { fields, found, companyName };
}

module.exports = { scanRows, KEYWORDS, cellNum };
