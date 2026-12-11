/**
 * JSON 文件存储：用户 / 报告 / 政策库 / 班级 / 任务
 * 首次启动自动初始化演示数据（含一份完整示例审查报告）
 */
const fs = require('fs');
const path = require('path');
const DATA_DIR = path.join(__dirname, 'data');
const STORE = path.join(DATA_DIR, 'store.json');

const { executeAll, riskLevel, summarize } = require('./engine');

function demoReviewData() {
  return {
    company_name: '华彩科技有限公司', employees: 120,
    monetary: 8000000, receivables: 55000000, inventory: 12000000,
    total_current_assets: 45000000, fixed_assets: 20000000,
    total_assets: 80000000, total_current_liab: 40000000,
    total_liabilities: 52000000, equity: 28000000,
    revenue: 100000000, cost: 78000000, tax_surcharge: 600000,
    selling_exp: 4000000, admin_exp: 3000000, finance_exp: 1200000,
    rd_exp: 2000000, total_profit: 6000000, net_profit: 4500000,
    vat_revenue: 94000000, vat_paid: 1600000,
    cit_taxable: 4800000, cit_paid: 900000,
    salary: 12000000, entertainment: 600000, welfare: 2000000,
    advertising: 16000000, donation: 0,
    vat_rate_pct: 13, burden_ref_pct: 2.5, is_small: '是', is_hightech: '否',
    rp_debt: 70000000, rp_interest: 5600000, rp_rate_pct: 8, market_rate_pct: 5,
    rp_margin_pct: 15, nonrp_margin_pct: 28,
  };
}

function initialStore() {
  const data = demoReviewData();
  const { findings, riskScore } = executeAll(data);
  return {
    users: [
      { id: '1', email: 'admin@test.com', name: '管理员', role: 'admin' },
      { id: '2', email: 'enterprise@test.com', name: '企业用户', role: 'enterprise', company: '示例科技有限公司' },
      { id: '3', email: 'teacher@test.com', name: '张老师', role: 'teacher' },
      { id: '4', email: 'student@test.com', name: '李同学', role: 'student' },
      { id: '5', email: 'tax@test.com', name: '税务机关', role: 'tax_authority' }
    ],
    reports: [
      { id: 'r1', title: '华彩科技有限公司 2025 年度财务报表审查', company: '华彩科技有限公司', period: '2025年度', riskScore, status: 'completed', data, findings, summary: summarize(findings), date: '2026-03-15' },
      { id: 'r2', title: '示例科技有限公司 2024Q2 税务审计报告', company: '示例科技有限公司', period: '2024Q2', riskScore: 72, status: 'completed',
        data: {}, findings: [
          { strategy: '税款比对分析', severity: 'high', type: '增值税抵扣', description: '发现3张异常抵扣发票', amount: 0, taxType: '增值税', regulation: '', suggestion: '建议核实发票真实性' },
          { strategy: '限额扣除检查', severity: 'medium', type: '成本费用', description: '部分费用凭证不完整', amount: 0, taxType: '企业所得税', regulation: '', suggestion: '补充相关凭证' }
        ], summary: '发现较高税务风险，主要涉及增值税抵扣问题。', date: '2024-06-15' },
      { id: 'r3', title: '示例科技有限公司 2024Q1 税务审计报告', company: '示例科技有限公司', period: '2024Q1', riskScore: 35, status: 'completed',
        data: {}, findings: [
          { strategy: '勾稽关系检查', severity: 'low', type: '发票合规', description: '发票管理基本规范', amount: 0, taxType: '', regulation: '', suggestion: '继续保持良好习惯' },
          { strategy: '收入确认审查', severity: 'medium', type: '收入确认', description: '部分收入确认时点存在偏差', amount: 0, taxType: '', regulation: '', suggestion: '建议核实合同条款' }
        ], summary: '整体税务风险较低，建议关注收入确认时点问题。', date: '2024-03-15' }
    ],
    policies: [
      { id: 'p1', title: '增值税专用发票使用规定', content: '增值税专用发票是纳税人销售货物或者提供应税劳务开具的发票，是购买方支付增值税额并可按照增值税有关规定据以抵扣增值税进项税额的凭证。', category: '增值税', tags: ['增值税', '发票', '抵扣'] },
      { id: 'p2', title: '企业所得税税前扣除凭证管理办法', content: '企业发生支出，应取得税前扣除凭证，作为计算企业所得税应纳税所得额时扣除相关支出的依据。', category: '企业所得税', tags: ['企业所得税', '扣除', '凭证'] },
      { id: 'p3', title: '个人所得税专项附加扣除暂行办法', content: '个人所得税专项附加扣除，是指个人所得税法规定的子女教育、继续教育、大病医疗、住房贷款利息、住房租金和赡养老人等六项专项附加扣除。', category: '个人所得税', tags: ['个人所得税', '专项扣除', '子女教育'] }
    ],
    classes: [
      { id: 'c1', name: '2024秋季税务审计班', teacherId: '3', inviteCode: 'TAX2024A', students: ['4'], description: '面向本科生的税务审计实训课程' }
    ],
    tasks: [
      { id: 't1', title: '企业所得税审计实训', classId: 'c1', deadline: '2026-12-31', status: 'published', description: '完成企业所得税申报表的审计分析' }
    ]
  };
}

let db = null;
function load() {
  if (db) return db;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(STORE)) {
    try { db = JSON.parse(fs.readFileSync(STORE, 'utf8')); return db; } catch (e) { /* 重建 */ }
  }
  db = initialStore();
  save();
  return db;
}
function save() {
  fs.writeFileSync(STORE, JSON.stringify(db, null, 2), 'utf8');
}
function getDb() { return load(); }

module.exports = { getDb, save, demoReviewData };
