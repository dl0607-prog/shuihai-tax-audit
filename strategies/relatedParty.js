/**
 * 策略5：关联交易审查（资本弱化 / 利率 / 转让定价）
 * 依据：财税〔2008〕121号、企业所得税法第四十一、四十六条
 */
const { num, fm } = require('./util');

module.exports = function relatedParty(d) {
  const f = [];
  const debt = num(d.rp_debt), eq = num(d.equity), itc = num(d.rp_interest);

  // 1. 资本弱化
  if (debt > 0 && eq > 0) {
    const ratio = debt / eq;
    if (ratio > 2) {
      const nonDeduct = itc * (1 - 2 / ratio);
      f.push({ severity: 'high', type: '资本弱化——债资比超标',
        description: `关联方债资比 ${ratio.toFixed(2)}:1，超过标准 2:1（关联方债务 ${fm(debt)} 元 / 所有者权益 ${fm(eq)} 元）。`,
        amount: nonDeduct * 0.25, taxType: '企业所得税', regulation: '财税〔2008〕121号',
        suggestion: `超标部分利息不得税前扣除，预估不得扣除利息 ${fm(nonDeduct)} 元，补缴所得税约 ${fm(nonDeduct * 0.25)} 元。` });
    }
  }

  // 2. 关联借款利率
  const rpRate = parseFloat(d.rp_rate_pct), mkt = parseFloat(d.market_rate_pct) || 5;
  if (rpRate) {
    if (rpRate > mkt * 1.5) {
      f.push({ severity: 'high', type: '关联方借款利率超过合理区间',
        description: `关联借款利率 ${rpRate}% 显著高于市场基准利率 ${mkt}% 的 1.5 倍（合理上限 ${fm(mkt * 1.5)}%），超额利息不得税前扣除，可能构成变相利润转移。`,
        amount: 0, taxType: '企业所得税', regulation: '企业所得税法第四十六条',
        suggestion: '按市场利率重算可扣除利息，超标部分纳税调增；如涉及境内关联方，关注特别纳税调整风险。' });
    } else if (rpRate < mkt * 0.5) {
      f.push({ severity: 'medium', type: '关联方借款利率明显偏低',
        description: `关联借款利率 ${rpRate}% 低于市场基准 ${mkt}% 的一半，可能涉及隐性利益输送。`,
        amount: 0, taxType: '企业所得税', regulation: '',
        suggestion: '核实交易实质与定价依据，关注是否构成其他形式的利润转移。' });
    }
  }

  // 3. 转让定价
  const rpm = parseFloat(d.rp_margin_pct), npm = parseFloat(d.nonrp_margin_pct);
  if (!isNaN(rpm) && !isNaN(npm)) {
    const diff = npm - rpm;
    if (diff >= 10) {
      const rev = num(d.revenue);
      f.push({ severity: 'high', type: '关联交易定价偏低',
        description: `关联方销售毛利率 ${rpm}% 显著低于非关联方 ${npm}%，差异 ${diff.toFixed(0)} 个百分点，存在通过转让定价向关联方转移利润的疑点。`,
        amount: rev > 0 ? rev * diff / 100 / 2 : 0, taxType: '企业所得税', regulation: '企业所得税法第四十一条',
        suggestion: '准备同期资料证明定价公允性，必要时主动开展特别纳税调整自查，避免稽查阶段被全额调整并加收利息。' });
    }
  }
  return f;
};
