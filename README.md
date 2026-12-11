# 税海拾珠 - AI税务审计平台（Node.js 版）

在原「税海拾珠」SaaS 演示平台基础上，接入了**财务报表智能审查引擎**（参考 financial-statement-review 架构重写）。

## 启动

```bash
cd shuihai-platform
npm install        # 首次运行
node server.js     # 或 npm start
```

打开 http://localhost:3000 （演示账号：任意邮箱 + 任意密码）

## 功能

### 平台（继承原版全部页面）
- 五角色登录：企业用户 / 税务机关 / 高校教师 / 高校学生 / 管理员
- 工作台（实时统计 + 图表）、风险监控大屏、批量筛查、智能问答
- 班级 / 任务 / 作业批改 / 成绩（教学场景）、用户 / 政策库 / 预警规则（管理场景）

### 智能审查引擎（新增）
- **文件解析**：上传 .xlsx / .xls / .csv / .pdf / .docx，服务端自动扫描科目行提取数值（支持"编制单位""期末余额"等常见格式）
- **7 大审查策略**：勾稽关系检查、税款比对分析、限额扣除检查、税收优惠审查、关联交易审查、收入确认审查、成本操纵识别
- **风险评分**：高 25 分 / 中 10 分 / 低 3 分加权，0-100 分
- **报告管理**：报告持久化存储（data/store.json）、详情查看、Markdown 审查意见书下载、打印

## 结构

```
shuihai-platform/
├── server.js               # Express 服务（API + 静态页面）
├── engine.js               # 策略管理器 + 评分 + Markdown 报告生成
├── store.js                # JSON 文件存储（含演示数据）
├── parsers/                # 文件解析（Excel/CSV/PDF/Word → 统一行扫描）
│   ├── rowScanner.js       #   科目关键词 → 标准字段
│   ├── officeParser.js     #   xlsx / csv
│   └── docParser.js        #   pdf / docx
├── strategies/            # 审查策略（可继续扩展）
└── public/index.html       # 前端（原税海拾珠 UI 升级版）
```

## 扩展策略

在 `strategies/` 下新建模块（导出 `function(data) → findings[]`），并在 `engine.js` 的 STRATEGIES 注册即可自动执行。

## 免责声明

审查意见基于预设规则生成，仅供专业参考，不构成正式审计或税务意见。
