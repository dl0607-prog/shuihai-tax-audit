/**
 * 策略4：税收优惠审查（小型微利 / 高新技术企业）
 * 依据：财税〔2023〕12号、国科发火〔2016〕32号第十一条
 */
const { num, fm } = require('./util');

module.exports = function taxPreference(d) {
  const f = [];
  const cit = num(d.cit_taxable), emp = parseInt(d.employees) || 0, ta = num(d.total_assets);
  const isSmall = d.is_small === '是';

  if (isSmall) {
    const fails = [];
    if (cit > 3000000) fails.push(`应纳税所得额 ${fm(cit)} 元超过 300 万元限额`);
    if (emp > 300) fails.push(`从业人数 ${emp} 人超过 300 人限额`);
    if (ta > 50000000) fails.push(`资产总额 ${fm(ta)} 元超过 5000 万元限额`);
    if (fails.length) {
      f.push({ severity: 'high', type: '小型微利企业条件不符',
        description: fails.join('；') + '。不应继续享受小型微利优惠税率，应按法定税率补缴税款。',
        amount: 0, taxType: '企业所得税', regulation: '财税〔2023〕12号',
        suggestion: '立即停止适用优惠税率，按 25% 重算应纳税额并补缴差额及滞纳金；同时核查以前年度适用是否合规。' });
    } else {
      f.push({ severity: 'info', type: '小型微利企业条件核查通过',
        description: `应纳税所得额 ${fm(cit)} 元 ≤300万、从业人数 ${emp} 人 ≤300、资产总额 ${fm(ta)} 元 ≤5000万，符合小型微利企业条件（实际税负 5%，政策延续至 2027 年底）。`,
        amount: 0, taxType: '企业所得税', regulation: '财税〔2023〕12号', suggestion: '' });
    }
  } else if (cit > 0 && cit <= 3000000 && emp > 0 && emp <= 300 && ta > 0 && ta <= 50000000) {
    f.push({ severity: 'info', type: '疑似符合小型微利企业条件',
      description: `应纳税所得额 ${fm(cit)} 元、从业人数 ${emp} 人、资产总额 ${fm(ta)} 元均未超限额，但当前未按小微优惠申报，可测算是否适用（实际税负 5%）。`,
      amount: 0, taxType: '企业所得税', regulation: '财税〔2023〕12号',
      suggestion: '建议测算适用优惠的节税额，符合条件的及时变更申报。' });
  }

  if (d.is_hightech === '是') {
    const rd = num(d.rd_exp), rev = num(d.revenue);
    if (rev > 0 && rd > 0) {
      const p = rd / rev * 100;
      if (p < 3) {
        f.push({ severity: 'medium', type: '研发费用占比不足',
          description: `研发费用占收入比 ${p.toFixed(2)}%，低于高新技术企业认定要求（收入 2 亿元以上需 ≥3%，5000 万~2 亿元需 ≥4%，5000 万元以下需 ≥5%），可能影响高新资质维持。`,
          amount: 0, taxType: '企业所得税', regulation: '国科发火〔2016〕32号第十一条',
          suggestion: '规范研发费用归集口径，关注高新证书有效期，过期后不得继续适用 15% 优惠税率。' });
      }
    }
  }
  return f;
};
