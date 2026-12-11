/**
 * 策略6：收入确认审查（基于 CAS 14 的简化静态检查）
 * 依据：企业会计准则第14号——收入
 */
const { num, fm } = require('./util');

module.exports = function revenueRecognition(d) {
  const f = [];
  const rev = num(d.revenue), ar = num(d.receivables);

  // 1. 应收账款占比（提前/突击确认收入迹象）
  if (rev > 0 && ar > 0) {
    const p = ar / rev * 100;
    if (p > 50) {
      f.push({ severity: 'medium', type: '应收账款占比过高',
        description: `应收账款 ${fm(ar)} 元占营业收入 ${p.toFixed(1)}%，回款质量差，可能存在放宽信用政策突击确认收入或虚增收入风险。`,
        amount: 0, taxType: '增值税、企业所得税', regulation: '企业会计准则第14号——收入',
        suggestion: '抽查期末大额应收的合同、发货签收与期后回款，验证收入确认的真实性与截止正确性。' });
    } else if (p > 30) {
      f.push({ severity: 'low', type: '应收账款占比偏高',
        description: `应收账款占营业收入 ${p.toFixed(1)}%，建议关注回款质量与信用政策。`,
        amount: 0, taxType: '', regulation: '', suggestion: '核对期末大额应收余额的函证与期后回款情况。' });
    }
  }

  // 2. 收入与增值税申报口径（时点性差异提示）
  if (rev > 0 && num(d.vat_revenue) > 0 && rev > num(d.vat_revenue) * 1.02) {
    f.push({ severity: 'low', type: '会计收入确认与增值税纳税义务时点差异',
      description: `会计收入 ${fm(rev)} 元高于增值税申报收入 ${fm(num(d.vat_revenue))} 元，需关注纳税义务发生时间是否晚于收入确认。`,
      amount: 0, taxType: '增值税', regulation: '增值税暂行条例第十九条',
      suggestion: '梳理分期收款、预收款、委托代销等特殊业务的纳税义务发生时间。' });
  }
  return f;
};
