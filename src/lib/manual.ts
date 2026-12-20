type SearchPage = { href: string; sections: {id:string; title:{en:string; zh:string}; search:string}[] };
let index: SearchPage[] | undefined;

function setup() {
  const root = document.querySelector<HTMLElement>(".docs-shell");
  if (!root) return;
  const single = new AbortController();
  const {signal} = single;
  document.addEventListener("astro:before-swap", () => single.abort(), { once: true });
  const sidebar = root.querySelector<HTMLDetailsElement>(".docs-sidebar")!;
  const small = matchMedia("(max-width:900px)");
  const active = sidebar.querySelector<HTMLElement>("[aria-current]")!;
  const resize = () => {
    sidebar.open = !small.matches;
    if (sidebar.open) sidebar.scrollTop = active.offsetTop - sidebar.clientHeight / 2;
  };
  resize();
  small.addEventListener("change", resize, {signal});
  const toc = root.querySelectorAll<HTMLAnchorElement>(".docs-toc a");
  const headings = Array.from(root.querySelectorAll<HTMLElement>(".docs-content h2"));
  function highlight() {
    const above = headings.filter(el => el.getBoundingClientRect().top <= 146);
    const current = above.at(-1) || headings[0];
    for (const a of toc) {
      if (a.hash === "#" + current.id) a.setAttribute("aria-current","location");
      else a.removeAttribute("aria-current");
    }
  }
  const box = sidebar.querySelector<HTMLInputElement>("[data-docs-search]")!;
  const links = sidebar.querySelectorAll<HTMLAnchorElement>("[data-docs-title]");
  const empty = sidebar.querySelector<HTMLElement>(".docs-empty")!;
  let loading = false;
  const search = () => {
    const text = box.value.trim().toLowerCase();
    let shown = 0;
    sidebar.classList.toggle("searching", !!text);
    links.forEach(link => {
      const href = link.pathname;
      const title = link.dataset.docsTitle?.includes(text);
      const result = text && index?.find(item => item.href === href)?.sections.find(s =>
        (s.title.en.toLowerCase() + " " + s.title.zh).includes(text) || s.search.includes(text));
      link.querySelector("small")?.remove();
      link.setAttribute("href", href);
      link.hidden = !title && !result;
      if (!link.hidden) shown++;
      if (!title && result) {
        const small = document.createElement("small");
        small.textContent = result.title[document.documentElement.lang === "zh" ? "zh" : "en"];
        link.append(small);
        link.setAttribute("href", href + "#" + result.id);
      }
    });
    empty.hidden = shown > 0 || loading;
    if (text) sidebar.scrollTop = 0;
  };
  const load = async () => {
    if (loading || index) return;
    loading = true;
    try {
      const res = await fetch("/docs/search.json", {signal});
      if (res.ok) index = await res.json();
    } catch { /* Title search also works offline. */ }
    finally { loading = false; if (!signal.aborted) search(); }
  };
  box.addEventListener("focus", load);
  box.addEventListener("input", () => { load(); search(); });
  document.addEventListener("keydown", e => {
    if (e.key === "/" && !(e.target instanceof HTMLInputElement) && !(e.ctrlKey || e.altKey || e.metaKey)) {
      e.preventDefault();
      sidebar.open = true;
      box.focus();
      box.select();
    } else if (e.target === box && e.key === "Escape") {
      box.value = "";
      search();
      box.blur();
      resize();
    } else if (e.target === box && e.key === "Enter") {
      sidebar.querySelector<HTMLAnchorElement>(".docs-nav-link:not([hidden])")?.click();
    }
  }, {signal});
  root.querySelectorAll<HTMLAnchorElement>(".docs-toc-mobile a, .docs-nav a").forEach(link => {
    link.addEventListener("click", () => {
      if (small.matches) sidebar.open = false;
      root.querySelector<HTMLDetailsElement>(".docs-toc-mobile")!.open = false;
    });
  });
  const template = document.querySelector<HTMLTemplateElement>("#copy-snippet")!;
  root.querySelectorAll<HTMLPreElement>("pre").forEach(pre => {
    const button = template.content.firstElementChild!.cloneNode(true) as HTMLButtonElement;
    const wrap = document.createElement("div");
    wrap.className = "manual-code";
    pre.replaceWith(wrap);
    wrap.append(pre,button);
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent || "");
        button.dataset.copied = "";
        setTimeout(() => delete button.dataset.copied, 1450);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(pre);
        document.getSelection()?.removeAllRanges();
        document.getSelection()?.addRange(range);
      }
    });
  });
  const title = root.querySelector("h1")!;
  const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')!;
  function localise() {
    const zh = document.documentElement.lang === "zh";
    document.title = (title.querySelector(zh ? '[lang="zh"]' : '[lang="en"]')!.textContent || "") +
      (zh ? " · CellScript 文档" : " · CellScript Docs");
    description.content = (zh ? description.dataset.chinese : description.dataset.english)!;
    if (box.value) search();
    highlight();
  }
  localise();
  let reading: {heading: HTMLElement; top: number} | undefined;
  window.addEventListener("cellscript:before-locale-change", () => {
    const heading = headings.filter(h => h.getBoundingClientRect().top <= 146).at(-1);
    reading = heading && {heading, top: heading.getBoundingClientRect().top};
  }, {signal});
  window.addEventListener("cellscript:locale-change", () => {
    const address = new URL(location.href);
    address.searchParams.set("lang", document.documentElement.lang);
    history.replaceState(history.state, "", address);
    localise();
    if (reading) {
      window.scrollBy({top: reading.heading.getBoundingClientRect().top - reading.top, behavior: "instant"});
      reading = undefined;
    }
  }, {signal});
  window.addEventListener("storage", localise, {signal});
  window.addEventListener("scroll", highlight, {signal,passive:true});
}

document.addEventListener("astro:page-load", setup);
