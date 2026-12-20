import caret from "@phosphor-icons/core/regular/caret-right.svg?raw";
import cube from "@phosphor-icons/core/regular/cube.svg?raw";

type Cell = { binding: string; type: string };
type Action = {
  name: string;
  inputs: Cell[];
  outputs: Cell[];
  mutations: Cell[];
  cycles: number | null;
  runtime: string[];
  effects: {
    context_reads: { source: { kind: string; index?: number }; access: string }[];
    lifecycle_ops: string[];
    process_ops: string[];
  };
};
type CellType = { name: string; qualifiedName?: string; kind: string; capabilities?: string[]; encoded_size?: number };
type Copy = (key: string) => string;

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const token = (text: string) => `<code>${escape(text)}</code>`;

function facts(label: string, items: string[]) {
  if (!items.length) return "";
  return `<div class="pg-fact"><dt>${escape(label)}</dt><dd>${items.map(token).join("")}</dd></div>`;
}

function actionHeader(action: Action, index: number, copy: Copy) {
  const name = escape(action.name);
  return `<button class="pg-symbol pg-action-head" type="button" data-inspect-kind="action" data-inspect-name="${name}">
    <span class="pg-ordinal" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
    <code>${name}</code>
    ${action.cycles == null ? "" : `<small>${action.cycles.toLocaleString()} ${escape(copy("cycles"))}</small>`}
    <span class="pg-symbol-more" aria-hidden="true">${caret}</span>
  </button>`;
}

function flowSide(label: string, cells: Cell[], empty: string) {
  return `<div role="group" aria-label="${escape(label)}" class="pg-flow-side">
    ${cells.map(({ type, binding }) => `<button class="pg-flow-cell" type="button"
      data-inspect-kind="type" data-inspect-name="${escape(type)}">
      <span aria-hidden="true">${cube}</span>${token(type)}<small>${escape(binding)}</small>
    </button>`).join("") || `<span class="pg-flow-empty">${escape(empty)}</span>`}
  </div>`;
}

// The middle junction represents the action. Inputs and outputs are sets,
// so drawing a one-to-one edge between individual Cells would be misleading.
function flowConnector(inputs: number, outputs: number) {
  const branches = (count: number, incoming: boolean) =>
    Array.from({ length: Math.max(1, count) }, (_, index) => {
      const y = 100 * (index + 0.5) / Math.max(1, count);
      const path = incoming
        ? `M0 ${y} C32 ${y} 18 50 50 50`
        : `M50 50 C82 50 68 ${y} 100 ${y}`;
      return `<path d="${path}" vector-effect="non-scaling-stroke" ${count ? "" : 'stroke-dasharray="3 4"'}/>`;
    }).join("");
  return `<span class="pg-flow-connector" aria-hidden="true">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.6">
      ${branches(inputs, true)}${branches(outputs, false)}
    </svg>
    <i></i>
  </span>`;
}

const readsOf = (action: Action) => action.effects.context_reads.map(({ source, access }) =>
  `${source.kind}${source.index === undefined ? "" : `[${source.index}]`}.${access}`);

export function flowMarkup(actions: Action[], copy: Copy) {
  if (!actions.length) return `<div class="pg-flow-empty-state"><strong>${escape(copy("noFlowTitle"))}</strong><p>${escape(copy("noFlowBody"))}</p></div>`;
  return `<div class="pg-cell-flow" data-cell-flow>${actions.map((action, index) => `
    <article class="pg-flow-row" data-result data-search="${escape([...readsOf(action), ...action.effects.lifecycle_ops, ...action.effects.process_ops, ...action.runtime].join(" "))}">
      ${actionHeader(action, index, copy)}
      <div class="pg-flow-map">
        ${flowSide(copy("inputs"), action.inputs, copy("noInputs"))}
        ${flowConnector(action.inputs.length, action.outputs.length)}
        ${flowSide(copy("outputs"), action.outputs, copy("noOutputs"))}
      </div>
      ${action.mutations.length ? `<dl>${facts(copy("mutations"), action.mutations.map(cellLabel))}</dl>` : ""}
    </article>`).join("")}</div>`;
}

const cellLabel = (cell: Cell) => `${cell.binding}: ${cell.type}`;

function actionFacts(action: Action, copy: Copy) {
  const effects = facts(copy("effects.reads"), readsOf(action))
    + facts(copy("effects.lifecycle"), action.effects.lifecycle_ops)
    + facts(copy("effects.process"), action.effects.process_ops);
  return (effects || facts(copy("effect"), [copy("effects.empty")]))
    + facts(copy("runtimeFeatures"), action.runtime);
}

export function actionsMarkup(actions: Action[], copy: Copy) {
  if (!actions.length) return `<p class="pg-empty">${escape(copy("noActions"))}</p>`;
  return `<ul class="pg-action-list">${actions.map((action, index) => {
    return `<li data-result class="pg-action-item">
      ${actionHeader(action, index, copy)}
      <dl>
        ${facts(copy("consume"), action.inputs.map(cellLabel))}
        ${facts(copy("create"), action.outputs.map(cellLabel))}
        ${facts(copy("mutations"), action.mutations.map(cellLabel))}
        ${actionFacts(action, copy)}
      </dl>
    </li>`;
  }).join("")}</ul>`;
}

export function typesMarkup(types: CellType[], actions: Action[], copy: Copy) {
  if (!types.length) return `<p class="pg-empty">${escape(copy("noTypes"))}</p>`;
  const usage = new Map<string, Set<string>>();
  for (const action of actions) {
    for (const cell of [...action.inputs, ...action.outputs, ...action.mutations]) {
      if (!usage.has(cell.type)) usage.set(cell.type, new Set());
      usage.get(cell.type)!.add(action.name);
    }
  }
  return `<ul class="pg-type-list">${types.map((type) => {
    const actions = Array.from(usage.get(type.name) ?? []);
    return `<li data-result class="pg-type-item" data-search="${escape(type.qualifiedName ?? "")}">
      <button class="pg-symbol pg-type-head" title="${escape(type.qualifiedName ?? type.name)}" type="button" data-inspect-kind="type" data-inspect-name="${escape(type.name)}">
        <span class="pg-ordinal" aria-hidden="true">${cube}</span>${token(type.name)}
        ${type.encoded_size == null ? "" : `<small>${Number(type.encoded_size)} ${escape(copy("bytes"))}</small>`}
        <span class="pg-symbol-more" aria-hidden="true">${caret}</span>
      </button>
      <dl>
        ${facts(copy("kind"), [type.kind])}
        ${facts(copy("capabilities"), type.capabilities ?? [])}
        ${actions.length ? `<div class="pg-fact"><dt>${escape(copy("usedBy"))}</dt><dd>
          ${actions.map(name => related(name, "action")).join("")}
        </dd></div>` : ""}
      </dl>
    </li>`;
  }).join("")}</ul>`;
}

type Inspection =
  | (Action & { kind: "action"; parameters: { name: string; type: string }[] })
  | { kind: "type"; name: string; typeKind: string; encodedSize: number | null; capabilities: string[]; usedBy: string[] };

function related(name: string, kind: "action" | "type") {
  return `<button type="button" data-inspect-kind="${kind}" data-inspect-name="${escape(name)}">${token(name)}</button>`;
}

export function inspectorMarkup(view: Inspection, types: CellType[], copy: Copy) {
  const title = copy(view.kind === "action" ? "selectedAction" : "selectedType");
  const qualified = view.kind === "type" ? types.find(type => type.name === view.name)?.qualifiedName : null;
  const head = `<div class="pg-inspector-head">
      <span>${escape(title)}</span>
      <button type="button" data-inspector-clear>← ${escape(copy("showSummary"))}</button>
    </div>
    <code class="pg-inspector-title">${escape(view.name)}</code>
    ${qualified ? `<code class="pg-qualified">${escape(qualified)}</code>` : ""}
    <button class="pg-inspector-source" type="button" data-jump-kind="${view.kind}" data-jump-name="${escape(view.name)}">${escape(copy("showInSource"))}</button>`;
  if (view.kind === "type") {
    return head + `<dl>
      ${facts(copy("kind"), [view.typeKind])}
      ${view.encodedSize == null ? "" : facts(copy("encodedSize"), [view.encodedSize + " B"])}
      ${facts(copy("capabilities"), view.capabilities)}
      ${view.usedBy.length ? `<div class="pg-fact"><dt>${escape(copy("usedBy"))}</dt><dd>
        ${view.usedBy.map((name) => related(name, "action")).join("")}
      </dd></div>` : ""}
    </dl>`;
  }
  const names = new Set(types.map(type => type.name));
  const parameters = view.parameters.map(({ name, type }) =>
    `<div><dt>${token(name)}</dt><dd>${names.has(type) ? related(type, "type") : token(type)}</dd></div>`);
  return head + `${parameters.length ? `<section class="pg-parameters">
      <h3>${escape(copy("parameters"))}</h3><dl>${parameters.join("")}</dl>
    </section>` : ""}
    <dl class="pg-action-facts">${actionFacts(view, copy)}</dl>`;
}
