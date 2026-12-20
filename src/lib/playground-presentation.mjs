import { actionEffectFacts } from "./effect-facts.mjs";

const asArray = (value) => Array.isArray(value) ? value : [];

const normaliseCellRef = (value, index, fallback = "Cell") => {
  if (typeof value === "string") return { binding: value, type: fallback };
  const binding = String(value?.binding || value?.name || `cell_${index + 1}`);
  return {
    binding,
    type: String(value?.ty || value?.type || fallback),
  };
};

const paramsByBinding = (action) => new Map(
  asArray(action?.params)
    .filter((param) => param?.name && param?.ty)
    .map((param) => [String(param.name), String(param.ty)]),
);

const normaliseSet = (action, key) => {
  const params = paramsByBinding(action);
  return asArray(action?.[key]).map((value, index) => {
    const cell = normaliseCellRef(value, index);
    return { ...cell, type: cell.type === "Cell" ? (params.get(cell.binding) || "Cell") : cell.type };
  });
};

const runtimeFeatures = (action) => {
  const raw = action?.ckb_runtime_features || action?.runtime_features || action?.target_features || action?.runtime?.features || [];
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (raw && typeof raw === "object") return Object.keys(raw).filter((key) => Boolean(raw[key]));
  return typeof raw === "string" && raw.trim() ? [raw.trim()] : [];
};

export const deriveCellFlow = (data) => asArray(data?.actions).map((action) => ({
  name: String(action?.name || "action"),
  effects: actionEffectFacts(action),
  inputs: normaliseSet(action, "consume_set"),
  outputs: normaliseSet(action, "create_set"),
  mutations: normaliseSet(action, "mutate_set"),
  cycles: Number.isFinite(action?.estimated_cycles) ? action.estimated_cycles : null,
  runtime: runtimeFeatures(action),
}));

// Browser metadata may include both a module-qualified name and the same
// imported type's local name. Keep the raw metadata intact for JSON export.
// Only fold explicit imports with identical facts and an unambiguous binding.
export const displayPlaygroundTypes = (data, entrySource) => {
  const types = asArray(data?.types);
  const byName = new Map(types.map((type) => [type.name, type]));
  const imports = new Map();
  const path = /^[ \t]*use\s+([\p{XID_Continue}:]+)::(?:\{([^}]+)\}|([\p{XID_Continue}]+))\s*;/gmu;
  for (const [, module, group, single] of entrySource.matchAll(path)) {
    for (const item of (group || single).split(",")) {
      const name = item.trim();
      if (!name) continue;
      imports.set(name, imports.has(name) ? null : module + "::" + name);
    }
  }
  const aliases = new Map();
  const qualifiedNames = new Set();
  for (const [short, full] of imports) {
    if (!full || !byName.has(short) || !byName.has(full)) continue;
    const local = byName.get(short);
    const qualified = byName.get(full);
    if (JSON.stringify({ ...qualified, name: short }) !== JSON.stringify(local)) continue;
    if (asArray(data?.actions).some((action) => asArray(action.params).some((param) => param.ty === full))) continue;
    aliases.set(short, full);
    qualifiedNames.add(full);
  }
  return types.filter(({ name }) => !qualifiedNames.has(name))
    .map(type => aliases.has(type.name) ? { ...type, qualifiedName: aliases.get(type.name) } : type);
};

export const findPlaygroundSymbolLine = (source, name, kind = "action", fallback = 1) => {
  if (!source || !name) return fallback;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const prefix = kind === "type"
    ? "(?:resource|struct|enum|shared|receipt|schema)"
    : "(?:action|lock|fn)";
  const matcher = new RegExp(`^[ \\t]*${prefix}\\s+${escaped}(?![\\p{ID_Continue}_])`, "mu");
  const match = matcher.exec(source);
  if (!match) return fallback;
  return source.slice(0, match.index).split("\n").length;
};

export const derivePlaygroundInspector = (data, selection) => {
  const actions = deriveCellFlow(data);
  const types = asArray(data?.types);
  if (selection?.kind === "action") {
    const action = actions.find((item) => item.name === selection.name);
    if (action) {
      const source = data.actions.find((item) => item.name === action.name);
      const parameters = asArray(source?.params)
        .filter((param) => param?.name && param?.ty)
        .map(({ name, ty }) => ({ name: String(name), type: String(ty) }));
      return { kind: "action", ...action, parameters };
    }
  }
  if (selection?.kind === "type") {
    const type = types.find((item) => String(item?.name) === selection.name);
    if (type) {
      const usedBy = actions
        .filter((action) => [...action.inputs, ...action.outputs, ...action.mutations].some((cell) => cell.type === selection.name))
        .map((action) => action.name);
      return {
        kind: "type",
        name: String(type.name),
        typeKind: String(type.kind || "type"),
        capabilities: asArray(type.capabilities).map(String),
        encodedSize: Number.isFinite(type.encoded_size) ? type.encoded_size : null,
        usedBy,
      };
    }
  }
  return {
    kind: "summary",
    module: String(data?.module || "—"),
    target: String(data?.target_profile?.name || data?.target_profile || "ckb"),
    actions: actions.length,
    types: types.length,
    artifactSize: Number.isFinite(data?.artifact_size_bytes) ? data.artifact_size_bytes : null,
    artifactFormat: String(data?.artifact_format || "—"),
  };
};
