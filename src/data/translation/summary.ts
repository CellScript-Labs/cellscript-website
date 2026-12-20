import { comparisonCount, repositories } from "./repositories";
import { costs } from "./costs";

export const programmeSponsor = "The CellScript";
export const programmeSubject = "Porting Programme";
export const programmeName = `${programmeSponsor} ${programmeSubject}`;
export const programmeReportFilename = "CellScript-Porting-Programme.html";
export const date = "2026-12-15";
export const pairedCases = repositories.reduce((n, repo) => n + repo.cases, 0);
const signed = Object.values(costs.results).flatMap(r => r.panels)
  .filter(p => p.kind === "signed").reduce((n, p) => n + p.samples.length, 0);

export const stats = [
  { count: repositories.length, en: "CKB repositories", zh: "CKB 合约仓库" },
  { count: comparisonCount, en: "Script comparisons", zh: "脚本对比" },
  { count: pairedCases, en: "Paired VM cases", zh: "虚拟机对照用例" },
  { count: signed, en: "Signed transaction pairs", zh: "本地签名交易对" },
];

export const lead = {
  en: "From payment channels to digital identity.\nRewritten in CellScript, tested against the originals.",
  zh: "从支付通道到数字身份。\n以 CellScript 重写，与原版逐笔对照。",
};

const count = pairedCases.toLocaleString("en-US");
export const findings = {
  en: {
    overview: `Rust and CellScript 0.40 returned the same exit codes in all ${count} paired cases in the matrix. The ${comparisonCount} contract comparisons measure script groups, including external verifiers. A smaller script cost can still mean a larger transaction.`,
    examples: "What changed at transaction level",
    scope: "The signed pairs come from local chains. The matrix excludes those pairs, weighted replays and separate native mappings. Some checks still run in Rust. This round did not run the full release gate or establish production equivalence.",
  },
  zh: {
    overview: `矩阵中的 ${count} 组对照用例，CellScript 0.40 与 Rust 的退出码均一致。${comparisonCount} 项合约对比统计脚本组周期，包含实际运行的外部验证程序。脚本执行开销下降时，交易仍可能变大。`,
    examples: "完整交易的变化",
    scope: "签名交易对来自本地链。矩阵未计入这些交易对、加权回放和独立的原生映射。部分检查仍由 Rust 执行。本轮未运行统一发布门禁，尚未证明生产环境等价。",
  },
};

function guide(slug: string) {
  const record = costs.results[slug];
  return record.base + record.guide;
}

export const examples = [
  {
    name: "Bitcoin SPV", href: guide("bitcoin-spv"),
    en: "For 21 signed pairs, cycles fell from 49,221,792 to 39,655,177. Twelve extra dependencies added 444 bytes in total.",
    zh: "21 对签名交易的总周期从 49,221,792 降至 39,655,177。12 个额外依赖共增加 444 字节。",
  },
  {
    name: "Co-Build", href: guide("cobuild"),
    en: "Across two local deployments, ten confirmed spends cost 3.6% more cycles. Each carried one extra dependency. The prefix dry runs are separate.",
    zh: "两次本地部署的 10 对已确认交易总周期增加 3.6%，每笔多带一个依赖。前缀试运行另计。",
  },
  {
    name: "DID", href: guide("did-contracts"),
    en: "The 142 accepted transactions used 348,126,790 cycles in Rust and 357,943,110 with CellScript. The VM returned no whole-transaction costs for 401 rejections.",
    zh: "142 笔成功交易中，Rust 共消耗 348,126,790 周期，CellScript 共消耗 357,943,110 周期。虚拟机未返回 401 笔拒绝交易的完整周期。",
  },
  {
    name: "Perun", href: guide("perun"),
    en: "In 34 scenarios, 156 transactions succeeded and eight were rejected. The 211 extra dependencies added 7,807 bytes. Shorter DER signatures saved 11 bytes, leaving a net increase of 7,796 bytes.",
    zh: "34 个场景中有 156 笔交易成功、8 笔被拒绝。164 笔交易共增加 211 个依赖，扣除 DER 签名缩短的 11 字节后，净增 7,796 字节。",
  },
];
