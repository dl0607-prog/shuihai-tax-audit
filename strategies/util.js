/** 策略公共工具 */
function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; }
function fm(n) { return (Math.round(n * 100) / 100).toLocaleString('zh-CN', { maximumFractionDigits: 2 }); }
function pct(n, digits = 2) { return (n * 100).toFixed(digits); }

module.exports = { num, fm, pct };
