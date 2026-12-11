/**
 * 策略3：限额扣除检查
 * 招待费 / 福利费 / 广宣费 / 工会经费 / 捐赠
 * 依据：企业所得税法实施条例第四十至四十四条、企业所得税法第九条
 */
const { num, fm } = require('./util');

module.exports = function deductionLimits(d) {
  const f = [];
  const rev = num(d.revenue), sal = num(d.salary);
  const et = num(d.entertainment), wf = num(d.welfare), ad = num(d.advertising), dn = num(d.donation);
  const rate = d.is_small === '是' ? 0.05 : 0.25;

  if (rev > 0 && et > 0) {
    const limit = Math.min(et * 0.6, rev * 0.005), excess = et - limit;
    if (excess > 0) {
      f.push({ severity: 'medium', type: '业务招待费超标',
        description: `业务招待费 ${fm(et)} 元，扣除限额 = min（60%×招待费 ${fm(et * 0.6)}，0.5%×收入 ${fm(rev * 0.005)}）= ${fm(limit)} 元，超标 ${fm(excess)} 元需纳税调增。`,
        amount: excess * rate, taxType: '企业所得税', regulation: '企业所得税法实施条例第四十三条',
        suggestion: `超标部分不得税前扣除，预估增加所得税 ${fm(excess * rate)} 元。` });
    }
  }
  if (sal > 0 && wf > 0) {
    const limit = sal * 0.14, excess = wf - limit;
    if (excess > 0) {
      f.push({ severity: 'medium', type: '职工福利费超标',
        description: `职工福利费 ${fm(wf)} 元，扣除限额为工资薪金总额的 14%（${fm(limit)} 元），超标 ${fm(excess)} 元。`,
        amount: excess * rate, taxType: '企业所得税', regulation: '企业所得税法实施条例第四十条',
        suggestion: `超标部分纳税调增，预估增加所得税 ${fm(excess * rate)} 元。` });
    }
  }
  if (rev > 0 && ad > 0) {
    const limit = rev * 0.15, excess = ad - limit;
    if (excess > 0) {
      f.push({ severity: 'low', type: '广告费和业务宣传费超标',
        description: `广宣费 ${fm(ad)} 元，扣除限额为当年收入 15%（${fm(limit)} 元），超标 ${fm(excess)} 元。`,
        amount: 0, taxType: '企业所得税', regulation: '企业所得税法实施条例第四十四条',
        suggestion: '超标部分准予在以后纳税年度结转扣除，注意台账管理与暂时性差异确认。' });
    }
  }
  if (num(d.total_profit) > 0 && dn > 0) {
    const limit = num(d.total_profit) * 0.12, excess = dn - limit;
    if (excess > 0) {
      f.push({ severity: 'low', type: '公益性捐赠超标',
        description: `公益性捐赠 ${fm(dn)} 元，扣除限额为利润总额 12%（${fm(limit)} 元），超标 ${fm(excess)} 元。`,
        amount: 0, taxType: '企业所得税', regulation: '企业所得税法第九条',
        suggestion: '超标部分可在三年内结转扣除；确认捐赠是否通过公益性社会组织并取得合规票据。' });
    }
  }
  return f;
};
