/**
 * 税海拾珠 - AI税务审计平台 服务端
 * 启动：node server.js  （默认 http://localhost:3000）
 */
const express = require('express');
const multer = require('multer');
const path = require('path');
const { parseFile } = require('./parsers');
const { executeAll, riskLevel, summarize, buildMarkdown, STRATEGIES } = require('./engine');
const { getDb, save, demoReviewData } = require('./store');

const app = express();
const upload = multer({ limits: { fileSize: 20 * 1024 * 1024 } });
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

/* ---------- 登录 ---------- */
const ROLE_LABELS = { enterprise: '企业用户', tax_authority: '税务机关', teacher: '高校教师', student: '高校学生', admin: '管理员' };
app.post('/api/login', (req, res) => {
  const { role, email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: '请输入邮箱和密码' });
  const db = getDb();
  const user = db.users.find(u => u.role === role) || { id: '99', email, name: email.split('@')[0] || '用户', role };
  res.json({ id: user.id, email, name: user.name, role: user.role, company: user.company || '', roleLabel: ROLE_LABELS[user.role] || user.role });
});

/* ---------- 文件解析 ---------- */
app.post('/api/parse', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: '未收到文件' });
  try {
    const result = await parseFile(req.file.buffer, req.file.originalname);
    if (result.found === 0) {
      return res.status(422).json({ error: `未能从「${req.file.originalname}」识别标准科目（需包含"资产总计""营业收入"等标准科目行），可手动录入或使用示例数据。`, fields: {}, found: 0, companyName: '' });
    }
    res.json({ fields: result.fields, found: result.found, companyName: result.companyName, fileName: req.file.originalname });
  } catch (e) {
    res.status(422).json({ error: '解析失败：' + e.message });
  }
});

/* ---------- 执行审查 ---------- */
app.post('/api/review', (req, res) => {
  const { title, company, period, data } = req.body || {};
  if (!title || !company || !period) return res.status(400).json({ error: '请填写报告标题、企业名称与审计期间' });
  if (!data || typeof data !== 'object') return res.status(400).json({ error: '缺少审查数据' });
  const { findings, riskScore, strategyStats } = executeAll(data);
  const db = getDb();
  const report = {
    id: 'r' + Date.now(), title, company, period, riskScore, riskLevel: riskLevel(riskScore),
    status: 'completed', data, findings, strategyStats, summary: summarize(findings),
    date: new Date().toISOString().split('T')[0]
  };
  db.reports.unshift(report);
  save();
  res.json(report);
});

/* ---------- 报告 ---------- */
app.get('/api/reports', (req, res) => res.json(getDb().reports));
app.get('/api/reports/:id', (req, res) => {
  const r = getDb().reports.find(r => r.id === req.params.id);
  if (!r) return res.status(404).json({ error: '报告不存在' });
  res.json(r);
});
app.get('/api/reports/:id/download', (req, res) => {
  const r = getDb().reports.find(r => r.id === req.params.id);
  if (!r) return res.status(404).json({ error: '报告不存在' });
  const md = buildMarkdown(r);
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent('审查意见书_' + r.company + '.md')}`);
  res.type('text/markdown; charset=utf-8').send(md);
});
app.delete('/api/reports/:id', (req, res) => {
  const db = getDb();
  const i = db.reports.findIndex(r => r.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: '报告不存在' });
  db.reports.splice(i, 1); save();
  res.json({ ok: true });
});

/* ---------- 示例数据 ---------- */
app.get('/api/demo-data', (req, res) => res.json(demoReviewData()));

/* ---------- 统计（工作台/监控用） ---------- */
app.get('/api/stats', (req, res) => {
  const db = getDb();
  const reports = db.reports;
  const completed = reports.filter(r => r.status === 'completed');
  const highRisk = completed.filter(r => r.riskScore > 60);
  const sevCnt = { high: 0, medium: 0, low: 0 };
  completed.forEach(r => (r.findings || []).forEach(f => { if (sevCnt[f.severity] !== undefined) sevCnt[f.severity]++; }));
  res.json({
    totalReports: reports.length,
    completed: completed.length,
    processing: reports.length - completed.length,
    highRisk: highRisk.length,
    companies: new Set(reports.map(r => r.company)).size,
    sevCnt,
    compliance: completed.length ? Math.round((1 - highRisk.length / completed.length) * 100) : 100,
    strategies: Object.keys(STRATEGIES)
  });
});

/* ---------- 政策库 / 班级 / 任务 / 用户 ---------- */
app.get('/api/policies', (req, res) => res.json(getDb().policies));
app.get('/api/classes', (req, res) => res.json(getDb().classes));
app.get('/api/tasks', (req, res) => res.json(getDb().tasks));
app.get('/api/users', (req, res) => res.json(getDb().users.map(u => ({ ...u, status: '正常' }))));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✓ 税海拾珠 AI税务审计平台已启动`);
  console.log(`  地址: http://localhost:${PORT}`);
  console.log(`  解析格式: .xlsx / .xls / .csv / .pdf / .docx`);
  console.log(`  审查策略: ${Object.keys(STRATEGIES).join(' · ')}`);
});
