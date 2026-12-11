/**
 * 审查引擎：策略管理器 + 风险评分 + 报告生成
 */
const path = require('path');
const fs = require('fs');

const STRATEGIES = {
  '勾稽关系检查': require('./strategies/statementCheck'),
  '税款比对分析': require('./strategies/taxReconciliation'),
  '限额扣除检查': require('./strategies/deductionLimits'),
  '税收优惠审查': require('./strategies/taxPreference'),
  '关联交易审查': require('./strategies/relatedParty'),
  '收入确认审查': require('./strategies/revenueRecognition'),
  '成本操纵识别': require('./strategies/costManipulation'),
};

const SEV_WEIGHT = { high: 25, medium: 10, low: 3, info: 0 };

/** 执行全部策略，返回 { findings, riskScore, strategyStats } */
function executeAll(data) {
  const findings = [];
  const stats = {};
  for (const [name, fn] of Object.entries(STRATEGIES)) {
    let items = [];
    try { items = fn(data) || []; } catch (e) { items = [{ severity: 'info', type: name + '执行异常', description: String(e.message), amount: 0, taxType: '', regulation: '', suggestion: '' }]; }
    stats[name] = items.length;
    for (const it of items) findings.push({ strategy: name, ...it });
  }
  const sevOrder = { high: 0, medium: 1, low: 2, info: 3 };
  findings.sort((a, b) => (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9));
  let score = findings.reduce((s, f) => s + (SEV_WEIGHT[f.severity] || 0), 0);
  const riskScore = Math.min(100, Math.round(score));
  return { findings, riskScore, strategyStats: stats };
}

function riskLevel(score) {
  return score >= 70 ? '高风险' : score >= 40 ? '中风险' : '低风险';
}

function summarize(findings) {
  const n = s => findings.filter(f => f.severity === s).length;
  const highs = findings.filter(f => f.severity === 'high');
  let head = `共发现 ${findings.length} 项事项：高风险 ${n('high')}、中风险 ${n('medium')}、低风险 ${n('low')}、提示 ${n('info')}。`;
  if (highs.length) head += `重点关注：${highs.slice(0, 3).map(h => h.type).join('、')}${highs.length > 3 ? ' 等' : ''}。`;
  return head;
}

function fm(n) { return (Math.round(n * 100) / 100).toLocaleString('zh-CN', { maximumFractionDigits: 2 }); }
function N(d, k) { const v = d[k]; return (typeof v === 'number' && isFinite(v)) ? v : 0; }

/** 生成 Markdown 审查意见书 */
function buildMarkdown(report) {
  const d = report.data;
  const cnt = { high: 0, medium: 0, low: 0, info: 0 };
  report.findings.forEach(f => cnt[f.severity] = (cnt[f.severity] || 0) + 1);
  let md = `# 财务报表审查意见书\n\n`;
  md += `**被审查单位**：${report.company}\n\n**审查期间**：${report.period}\n\n**审查依据**：《中华人民共和国会计法》《企业会计准则》《企业所得税法》及实施条例、《增值税暂行条例》等\n\n**报告日期**：${report.date}\n\n---\n\n## 一、总体评价\n\n`;
  md += `本次审查共执行 ${Object.keys(STRATEGIES).length} 项策略，共产生 ${report.findings.length} 项发现：\n\n`;
  md += `| 高风险 | 中风险 | 低风险 | 提示/通过 |\n|---:|---:|---:|---:|\n| ${cnt.high || 0} | ${cnt.medium || 0} | ${cnt.low || 0} | ${cnt.info || 0} |\n\n`;
  md += `**综合风险评分**：${report.riskScore} 分（${riskLevel(report.riskScore)}）\n\n**总体意见**：${report.summary}\n\n`;
  md += `## 二、主要财务数据\n\n| 项目 | 金额（元） |\n|---|---:|\n`;
  [['资产总计', 'total_assets'], ['负债合计', 'total_liabilities'], ['所有者权益合计', 'equity'],
   ['营业收入', 'revenue'], ['营业成本', 'cost'], ['利润总额', 'total_profit'], ['净利润', 'net_profit']]
    .forEach(([l, k]) => { if (N(d, k)) md += `| ${l} | ${fm(N(d, k))} |\n`; });
  if (N(d, 'total_assets')) md += `\n资产负债率 ${fm(N(d, 'total_liabilities') / N(d, 'total_assets') * 100)}%`;
  if (N(d, 'revenue')) md += `；毛利率 ${fm((N(d, 'revenue') - N(d, 'cost')) / N(d, 'revenue') * 100)}%。\n`;
  md += `\n## 三、风险发现清单\n\n`;
  const names = { high: '（一）高风险事项', medium: '（二）中风险事项', low: '（三）低风险事项', info: '（四）提示事项' };
  let idx = 0;
  for (const s of ['high', 'medium', 'low', 'info']) {
    const list = report.findings.filter(f => f.severity === s);
    if (!list.length) continue;
    md += `### ${names[s]}\n\n`;
    list.forEach(f => {
      md += `${++idx}. **${f.type}** 〔${f.strategy}〕\n   - ${f.description}\n`;
      if (f.amount > 0) md += `   - 预估税款影响：约 ${fm(f.amount)} 元\n`;
      if (f.regulation) md += `   - 法规依据：${f.regulation}\n`;
      if (f.suggestion) md += `   - 整改建议：${f.suggestion}\n`;
    });
    md += `\n`;
  }
  md += `## 四、管理建议\n\n1. 对高风险事项逐项核实，必要时补缴税款及滞纳金；\n2. 建立税会差异台账，规范纳税调整事项的底稿管理；\n3. 关联交易定价建议准备同期资料备查；\n4. 本意见书基于所提供数据与预设规则生成，重大事项请咨询持证会计师或税务师复核。\n`;
  return md;
}

module.exports = { STRATEGIES, executeAll, riskLevel, summarize, buildMarkdown };
