import { renderLine } from "./highlight";

// Keep the browser's native caret and selection. Reuse highlighted lines across
// edits until the token context entering an unchanged line also matches.
export function createEditorLines(highlight: HTMLElement, gutter: HTMLElement) {
  let previous: string | undefined;
  let lines: string[] = [];
  let capabilities: boolean[] = [];
  let plainText = false;
  let measuredWidth = -1;
  let gutterLocale = "";
  let activeLine = 0;

  function update(source: string, plain: boolean, locale: string, lineLabel: (n: number) => string) {
    const changed = previous !== source || plain !== plainText;
    const relabel = gutterLocale !== locale;
    let first = lines.length;
    let end = first;
    if (changed) {
      const next = source.split("\n");
      const sameMode = plain === plainText;
      first = 0;
      while (sameMode && first < next.length && next[first] === lines[first]) first++;
      let tail = 0;
      while (sameMode && tail < Math.min(next.length, lines.length) - first
        && next[next.length - tail - 1] === lines[lines.length - tail - 1]) tail++;

      const context = { inCapabilityList: capabilities[first - 1] ?? false };
      const updated = capabilities.slice(0, first);
      const fragment = document.createDocumentFragment();
      end = first;
      while (end < next.length) {
        if (end === next.length - tail) {
          const oldState = capabilities[lines.length - tail - 1] ?? false;
          if (oldState === context.inCapabilityList) break;
          tail--;
        }
        const i = end++;
        const row = document.createElement("span");
        row.className = "pg-code-line";
        if (!next[i]) row.append(document.createElement("br"));
        else if (plain) row.textContent = next[i];
        else row.innerHTML = renderLine(next[i], context);
        fragment.append(row);
        updated.push(context.inCapabilityList);
      }
      highlight.children[activeLine - 1]?.classList.remove("current-line");
      const range = document.createRange();
      range.setStart(highlight, first);
      range.setEnd(highlight, lines.length - tail);
      range.deleteContents();
      highlight.insertBefore(fragment, highlight.childNodes[first] ?? null);
      capabilities = updated.concat(capabilities.slice(lines.length - tail));
      if (next.length !== lines.length) end = next.length;
      lines = next;
      previous = source;
      plainText = plain;
    }

    const width = highlight.clientWidth;
    if (!width) {
      measuredWidth = -1;
      return;
    }
    if (width !== measuredWidth) {
      first = 0;
      end = lines.length;
      measuredWidth = width;
    }
    // Deleting only a trailing block leaves no new lines to measure.
    if (first === end && !relabel && gutter.childElementCount === lines.length) return;

    // Read all wrapped row heights before writing any gutter styles.
    const heights: number[] = [];
    for (let i = first; i < end; i++) heights.push(highlight.children[i].getBoundingClientRect().height);
    while (gutter.childElementCount > lines.length) gutter.lastElementChild!.remove();
    const numbers = document.createDocumentFragment();
    for (let i = gutter.childElementCount; i < lines.length; i++) {
      const span = document.createElement("span");
      span.dataset.gutterLine = span.textContent = String(i + 1);
      if (!relabel) span.title = lineLabel(i + 1);
      numbers.append(span);
    }
    gutter.append(numbers);
    if (relabel) {
      gutterLocale = locale;
      Array.from(gutter.children).forEach((row, i) => row.setAttribute("title", lineLabel(i + 1)));
    }
    heights.forEach((height, index) => {
      const row = gutter.children[first + index] as HTMLElement;
      const value = height + "px";
      if (row.style.height !== value) row.style.height = value;
    });
  }

  function select(line: number) {
    if (activeLine !== line) {
      gutter.children[activeLine - 1]?.classList.remove("current-line");
      highlight.children[activeLine - 1]?.classList.remove("current-line");
      activeLine = line;
    }
    for (const container of [gutter, highlight]) {
      const row = container.children[line - 1];
      if (row && !row.classList.contains("current-line")) row.classList.add("current-line");
    }
  }

  return { update, select, invalidate: () => { measuredWidth = -1; } };
}
