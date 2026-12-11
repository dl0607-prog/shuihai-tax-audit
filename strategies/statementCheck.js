/**
 * 策略1：勾稽关系与结构检查
 * 依据：《企业会计准则——基本准则》会计恒等式等
 */
const { num, fm } = require('./util');

module.exports = function statementCheck(d) {
  const f = [];
  const ta = num(d.total_assets), tl = num(d.total_liabilities), eq = num(d.equity);
  if (ta && tl && eq) {
    const diff = ta - tl - eq, p = Math.abs(diff) / ta;
    if (p > 0.01) {
      f.push({ severity: 'high', type: '资产负债表勾稽关系不符',
        description: `资产总计(${fm(ta)}元) ≠ 负债合计(${fm(tl)}元) + 所有者权益合计(${fm(eq)}元)，差异 ${fm(diff)} 元（${(p * 100).toFixed(2)}%）。`,
        amount: 0, taxType: '', regulation: '企业会计准则——基本准则（会计恒等式）',
        suggestion: '核实报表数据提取是否完整、科目余额是否串行，差异可能意味着报表编制错误或数据提取遗漏。' });
    } else {
      f.push({ severity: 'info', type: '资产负债表勾稽关系通过',
        description: `资产 = 负债 + 所有者权益恒等式成立（差异率 ${(p * 100).toFixed(3)}%）。`,
        amount: 0, taxType: '', regulation: '', suggestion: '' });
    }
    if (tl / ta > 0.7) {
      f.push({ severity: 'medium', type: '资产负债率偏高',
        description: `资产负债率 ${fm(tl / ta * 100)}%，超过 70% 警戒线，偿债压力较大。`,
        amount: 0, taxType: '', regulation: '',
        suggestion: '关注债务结构与到期分布，评估持续经营能力与融资风险。' });
    }
  }
  if (num(d.total_current_assets) && num(d.total_current_liab)) {
    const cr = num(d.total_current_assets) / num(d.total_current_liab);
    if (cr < 1) {
      f.push({ severity: 'low', type: '流动比率小于 1',
        description: `流动比率 ${cr.toFixed(2)}，流动资产不足以覆盖流动负债，存在短期流动性风险。`,
        amount: 0, taxType: '', regulation: '',
        suggestion: '关注一年内到期的债务偿付安排，必要时提前安排授信或调整债务期限。' });
    }
  }
  return f;
};
