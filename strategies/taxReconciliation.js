/**
 * 策略2：税款比对分析
 * 比对财务报表与纳税申报数据，识别少缴税款疑点
 * 依据：增值税暂行条例第十九条、企业所得税法第四条
 */
const { num, fm } = require('./util');

module.exports = function taxReconciliation(d) {
  const f = [];
  const rev = num(d.revenue), vatRev = num(d.vat_revenue), vatPaid = num(d.vat_paid);
  const vr = (parseFloat(d.vat_rate_pct) || 13) / 100;
  const citTax = num(d.cit_taxable), citPaid = num(d.cit_paid);

  // 1. 增值税申报收入差异
  if (rev > 0 && vatRev > 0) {
    const diff = rev - vatRev, p = diff / rev * 100;
    if (p > 5) {
      const under = diff / (1 + vr) * vr;
      f.push({ severity: 'high', type: '增值税申报收入偏低',
        description: `财务报表营业收入(${fm(rev)}元)高于增值税申报收入(${fm(vatRev)}元)，差异 ${p.toFixed(2)}%，可能存在少计增值税收入或未开票收入未申报。`,
        amount: under, taxType: '增值税', regulation: '增值税暂行条例第十九条',
        suggestion: `核实差异原因，如为未开票收入应及时补充申报，预估涉及少缴增值税约 ${fm(under)} 元。` });
    } else if (p > 2) {
      f.push({ severity: 'medium', type: '增值税申报收入存在差异',
        description: `财务收入与增值税申报收入差异 ${p.toFixed(2)}%（介于 2%~5%），需核实原因。`,
        amount: 0, taxType: '增值税', regulation: '增值税暂行条例',
        suggestion: '常见原因：视同销售、价外费用、纳税义务发生时间差异，建议逐笔核对。' });
    }
  }

  // 2. 增值税税负率
  if (rev > 0 && vatPaid > 0) {
    const burden = vatPaid / rev * 100, ref = parseFloat(d.burden_ref_pct) || 2.5;
    if (burden < ref * 0.6) {
      f.push({ severity: 'high', type: '增值税税负率显著偏低',
        description: `实际增值税税负率 ${burden.toFixed(2)}%，远低于行业参考值 ${ref}%。`,
        amount: 0, taxType: '增值税', regulation: '',
        suggestion: '结合进项结构分析：是否存在虚抵进项、进销不匹配、关联方定价转移税负等问题。' });
    } else if (burden < ref * 0.85) {
      f.push({ severity: 'medium', type: '增值税税负率偏低',
        description: `实际增值税税负率 ${burden.toFixed(2)}%，低于行业参考值 ${ref}% 的 85%。`,
        amount: 0, taxType: '增值税', regulation: '',
        suggestion: '建议自查进项发票合规性与适用税率是否正确。' });
    }
  }

  // 3. 企业所得税缴纳充足性（小微条件不符时按 25% 测算）
  if (citTax > 0 && citPaid > 0) {
    const smallOK = citTax <= 3000000 && (parseInt(d.employees) || 0) <= 300 && num(d.total_assets) <= 50000000;
    const declaredSmall = d.is_small === '是';
    const useSmall = declaredSmall && smallOK;
    const expected = useSmall ? citTax * 0.05 : citTax * 0.25;
    if (citPaid < expected * 0.9) {
      f.push({ severity: 'high', type: '企业所得税缴纳不足',
        description: `应纳税所得额 ${fm(citTax)} 元，${useSmall ? '按小微实际税负 5%' : '按 25% 税率'}测算应纳 ${fm(expected)} 元，实缴 ${fm(citPaid)} 元，缺口 ${fm(expected - citPaid)} 元。`,
        amount: expected - citPaid, taxType: '企业所得税', regulation: '企业所得税法第四条',
        suggestion: '核实预缴与汇算清缴情况，及时补缴税款及滞纳金，避免稽查处罚。' });
    }
  }
  return f;
};
