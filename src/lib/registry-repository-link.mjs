/** @param {unknown} value */
export function registryRepositoryHref(value) {
  if (typeof value !== "string" || !/^https:\/\//i.test(value)) return undefined;
  try {
    const url = new URL(value);
    return url.hostname && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}
