import raw from "./costs.json?raw";

const labels = {
  group: "Group cycles / 脚本组周期",
  tx: "Transaction cycles / 整笔周期",
  bytes: "Transaction / 交易 B",
  deps: "CellDeps / 依赖数",
  vector: "Witness vector / 向量 B",
  payload: "Witness payload / 载荷 B",
  fee: "Fee paid / 实付 shannons",
  instructions: "Instructions / 指令",
  ecalls: "ECALL",
  stack: "VM stack / 栈 B",
  touched: "VM pages / 触及页 B",
  sumTouched: "All VM pages / 各 VM 触及页之和 B",
  parent: "Parent cycles / 父程序周期",
  parentInstructions: "Parent instructions / 父程序指令",
  parentEcalls: "Parent ECALL / 父程序",
  parentStack: "Parent stack / 父程序栈 B",
  parentTouched: "Parent pages / 父程序触及页 B",
  external: "External cycles / 外部周期",
  externalInstructions: "External instructions / 外部指令",
  externalEcalls: "External ECALL / 外部程序",
  externalStack: "External stack / 外部栈 B",
  externalTouched: "External pages / 外部触及页 B",
  loading: "Loading & scheduling / 加载调度周期",
  programs: "Listed code incl. verifiers / 含验证程序 B",
  elf: "ELF / 程序 B",
  externalElf: "External ELF / 外部程序 B",
  occupied: "Listed code cells / 合计占用 shannons",
  capacity: "Occupied / 占用 shannons",
  externalCapacity: "External occupied / 外部占用 shannons",
  reserved: "Reserved / 预留 shannons",
};
type Key = keyof typeof labels;
type Metrics = Partial<Record<Key, number>>;
type Pair = [Metrics, Metrics];
interface Sample {
  name: string;
  path: string;
  exit: number | null;
  translatedExit?: number;
  rust: Metrics;
  cellscript: Metrics;
  weight?: number;
  peaks?: Pair;
}
export const scopes = {
  group: "Script group · 脚本组",
  signed: "Committed local transactions · 本地链已确认交易",
  trace: "Group trace · 脚本组分解",
  tx: "Transactions · 交易",
  dry: "Dry run · 试运行",
  mapping: "Native mapping · 原生映射",
  code: "Code cells · 代码部署",
  weighted: "Weighted replay · 加权回放",
};
interface Panel {
  en: string;
  zh: string;
  paths: string[];
  kind: keyof typeof scopes;
  samples: Sample[];
  images?: Pair;
}
interface Result {
  upstream: string;
  head: string;
  base: string;
  guide: string;
  panels: Panel[];
}
export const costs: { compiler: string; results: Record<string, Result> } = JSON.parse(raw);

const peakOnly = new Set<Key>(["stack", "touched", "sumTouched", "parentStack",
  "parentTouched", "externalStack", "externalTouched"]);
const keys = Object.keys(labels) as Key[];
const count = (list: Sample[]) => list.reduce((n, s) => n + (s.weight ?? 1), 0);
const integer = new Intl.NumberFormat("en-US");
const display = (n?: number) => n == null ? "n.m. 未测" : integer.format(n);

function compare(a: number | undefined, b: number | undefined, paired: boolean) {
  if (!paired || a == null || b == null) return [display(a), display(b), "—", "—"];
  const ratio = a === 0 ? "—" : b && b / a < 0.0005 ? "<0.001×" : (b / a).toFixed(3) + "×";
  return [display(a), display(b), (b > a ? "+" : "") + display(b - a), ratio];
}

// A missing observation is never a zero. Compare identical sample sets only.
// A weighted record already holds the sum and the actual single-run maximum.
function summarize(list: Sample[], key: Key, side: "rust" | "cellscript") {
  const observed = list.filter(s => s[side][key] != null);
  const maxima = observed.map(s => s.peaks ? s.peaks[side === "rust" ? 0 : 1][key] : s[side][key]);
  const total = !observed.length || peakOnly.has(key) ? undefined :
    observed.reduce((n, s) => n + s[side][key]!, 0);
  const peak = maxima.length && maxima.every((n): n is number => n != null) ? Math.max(...maxima) : undefined;
  return { n: count(observed), total, peak };
}

function section(label: string, list: Sample[], required: Set<Key>) {
  const rows = keys.flatMap(key => {
    const a = summarize(list, key, "rust");
    const b = summarize(list, key, "cellscript");
    if (!a.n && !b.n && !required.has(key)) return [];
    const same = list.every(s => (s.rust[key] != null) === (s.cellscript[key] != null));
    const n = same ? display(a.n || undefined) : [a.n || undefined, b.n || undefined].map(display).join(" / ");
    const total = peakOnly.has(key) ? undefined : compare(a.total, b.total, same);
    const peak = compare(a.peak, b.peak, same);
    return [{ key, title: labels[key], n, total, peak }];
  });
  return { label, n: display(count(list)), rows };
}

export function breakdown(panel: Panel) {
  const { kind, samples, images } = panel;
  const required = new Set<Key>();
  if (["signed", "tx", "dry"].includes(kind) || samples.some(s => s.rust.tx != null || s.cellscript.tx != null)) {
    required.add("tx");
  }
  if (["signed", "tx"].includes(kind)) required.add("fee");
  const accepted = samples.filter(s => s.exit === 0);
  const refused = samples.filter(s => s.exit != null && s.exit !== 0);
  const both = accepted.length && refused.length;
  const outcome = (s: Sample) => s.exit == null ? "Images · 程序" :
    s.exit === 0 ? "Accepted · 成功" : "Rejected · 拒绝";
  const sections = [section(both ? "All · 全部" : outcome(samples[0]), samples, required)];
  if (both) {
    sections.push(section(outcome(accepted[0]), accepted, required), section(outcome(refused[0]), refused, required));
  }
  if (images) {
    sections.push(section("Per build · 每个构建", [{
      name: panel.en, path: "", exit: null, rust: images[0], cellscript: images[1],
    }], new Set()));
  }
  const paths = new Map<string, Sample[]>();
  for (const s of samples) {
    const path = kind === "weighted" || kind === "code" ? s.name : s.path;
    if (!path) continue;
    const label = path + (s.exit == null ? "" : " · " + outcome(s));
    if (!paths.has(label)) paths.set(label, []);
    paths.get(label)!.push(s);
  }
  const details = Array.from(paths, ([label, list]) => section(label, list, required));
  return { sections, details };
}
