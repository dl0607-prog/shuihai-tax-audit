/**
 * 策略7：成本操纵识别（单期数据的简化版）
 * 依据：企业会计准则第1号——存货、基本准则
 */
const { num, fm } = require('./util');

module.exports = function costManipulation(d) {
  const f = [];
  const rev = num(d.revenue), cost = num(d.cost);

  if (rev > 0 && cost > 0) {
    const gm = (rev - cost) / rev * 100;
    if (gm < 5) {
      f.push({ severity: 'high', type: '毛利率异常偏低',
        description: `综合毛利率仅 ${gm.toFixed(2)}%，远低于常见水平，可能存在成本多结转、收入少计或体外循环。`,
        amount: 0, taxType: '', regulation: '企业会计准则第1号——存货',
        suggestion: '结合存货盘点与成本计算单核实结转准确性；比对增值税申报收入与开票流水。' });
    } else if (gm < 10) {
      f.push({ severity: 'medium', type: '毛利率偏低',
        description: `综合毛利率 ${gm.toFixed(2)}%，处于较低水平，建议结合行业均值评估合理性。`,
        amount: 0, taxType: '', regulation: '', suggestion: '与同行业上市公司毛利率对比，排查成本结转口径异常。' });
    }
    // 成本收入比过高且存货同步偏高（少结转利润的反向操纵：高估成本）
    if (cost / rev > 0.95 && num(d.inventory) > 0) {
      f.push({ severity: 'low', type: '成本占比接近收入',
        description: `营业成本占收入比 ${(cost / rev * 100).toFixed(1)}%，几乎无毛利空间，数据合理性存疑。`,
        amount: 0, taxType: '', regulation: '',
        suggestion: '核实成本归集是否包含资本性支出或与收入无关的支出。' });
    }
  }

  // 期间费用率异常（费用舞弊迹象）
  const periodExp = num(d.selling_exp) + num(d.admin_exp) + num(d.finance_exp);
  if (rev > 0 && periodExp > 0 && periodExp / rev > 0.4) {
    f.push({ severity: 'low', type: '期间费用率偏高',
      description: `三费合计 ${fm(periodExp)} 元占收入 ${(periodExp / rev * 100).toFixed(1)}%，费用规模异常，可能存在费用化调节利润或异常列支。`,
      amount: 0, taxType: '', regulation: '',
      suggestion: '抽查大额费用的凭证与业务实质，关注咨询费、服务费等敏感科目。' });
  }

  if (num(d.net_profit) > 0 && num(d.total_profit) > 0 && num(d.net_profit) > num(d.total_profit)) {
    f.push({ severity: 'low', type: '净利润大于利润总额',
      description: `净利润(${fm(num(d.net_profit))}元)大于利润总额(${fm(num(d.total_profit))}元)，可能存在所得税费用为负（递延所得税冲回）等情况，需核实。`,
      amount: 0, taxType: '', regulation: '', suggestion: '检查递延所得税资产确认依据是否充分。' });
  }
  return f;
};
