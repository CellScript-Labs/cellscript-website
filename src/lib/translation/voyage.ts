export {};

// One scout, then three waves. Each lane follows its own charted path.
const departures = [0, 3700, 4450, 5100, 7850, 8550, 9250, 12000, 12700, 13400];
const lane = (index: number) => index === 0 ? 0 : (index - 1) % 3;
const arrivals = departures.map((start, i) => start + (i === 0 ? 3500 : 3850 + lane(i) * 750));
const reset = arrivals[arrivals.length - 1] + 1800;
const duration = reset + 2400;
const glide = "cubic-bezier(0.77, 0, 0.175, 1)";

function crossing(path: SVGPathElement, index: number): Keyframe[] {
  const scout = index === 0;
  const last = index === departures.length - 1;
  const length = path.getTotalLength();
  // Sample the SVG once. The browser can then composite the crossing without
  // rereading layout as the viewport changes or the page scrolls.
  return Array.from({ length: 65 }, (_, n) => {
    const t = n / 64;
    const p = path.getPointAtLength(length * (scout ? .23 + .77 * t : last ? .9 * t : t));
    const swell = Math.sin(t * Math.PI * 5);
    const size = (scout ? .78 : .52 + lane(index) * .08) * (1 - t * .24);
    const departure = scout ? 1 : Math.min(1, t * 9);
    const arrival = last ? 1 : Math.min(1, (1 - t) * 9);
    return {
      transform: `translate(${p.x / 2.12}%, ${(p.y + swell * 3) / 2}%) scale(${size}) rotate(${swell * 2}deg)`,
      opacity: departure * arrival,
    };
  });
}

class TranslationVoyage extends HTMLElement {
  private controller?: AbortController;

  async connectedCallback() {
    const { signal } = (this.controller = new AbortController());
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const animations: Animation[] = [];
    let visible = false;

    const sync = () => {
      for (const animation of animations) {
        if (visible && !document.hidden) animation.play();
        else animation.pause();
      }
    };
    const clear = () => {
      for (const animation of animations) animation.cancel();
      animations.length = 0;
    };
    const setup = () => {
      clear();
      this.toggleAttribute("data-static", reduced.matches);
      if (reduced.matches) return;

      // Share one period. As the mist returns, fade the town out behind it and
      // bring the scout back offshore. The last pose matches the first exactly.
      const track = (node: Element, poses: Keyframe[], start: number, span: number, easing = "linear", ship = false) => {
        const first = poses[0];
        const last = poses[poses.length - 1];
        const frames: Keyframe[] = poses.map((pose, i) => ({
          ...pose, offset: (start + span * i / (poses.length - 1)) / duration, easing,
        }));
        if (start) frames.unshift({ ...first, offset: 0 });
        if (first.opacity || last.opacity) {
          frames.push({ ...last, offset: reset / duration, easing: "ease-in-out" });
          if (ship) {
            // Fade at anchor and move back to the departure point out of sight.
            frames.push({ ...last, opacity: 0, offset: (reset + 1000) / duration });
            frames.push({ ...first, opacity: 0, offset: (reset + 1200) / duration });
          }
          frames.push({ ...first, offset: 1 });
        } else {
          frames.push({ ...last, offset: 1 });
        }
        animations.push(node.animate(frames, { duration, iterations: Infinity }));
      };
      const part = (selector: string) => this.querySelector(selector)!;
      const ease = getComputedStyle(this).getPropertyValue("--ease-standard").trim();
      animations.push(part(".gt-gulls").animate([
        { transform: "translate(0,0)" }, { transform: "translate(9%,-4%)" },
      ], { duration, easing: "ease-in-out", direction: "alternate", iterations: Infinity }));
      for (const el of this.querySelectorAll(".gt-distant")) {
        track(el, [{ opacity: .34 }, { opacity: 1 }], 0, 2700, glide);
      }
      for (const side of ["west", "east"]) {
        track(part(`.gt-mist-${side}`), [
          { opacity: 1, transform: "translate(0,0)" },
          { opacity: 0, transform: `translate(${side === "west" ? -22 : 20}%, -8%)` },
        ], 0, 2900, "ease-in-out");
      }
      track(part(".gt-routes"), [{ opacity: 0 }, { opacity: .48 }], 2880, 1650);
      const routes = this.querySelectorAll<SVGPathElement>(".gt-routes path");
      const homes = this.querySelectorAll(".gt-home");
      this.querySelectorAll(".gt-ship").forEach((ship, i) => {
        const start = departures[i];
        track(ship, crossing(routes[lane(i)], i), start, arrivals[i] - start, "linear", true);
        track(homes[i], [
          { transform: "translateY(-12%) scale(.92)", opacity: 0 },
          { transform: "translateY(0) scale(1)", opacity: 1 },
        ], arrivals[i] - 150, 540, ease);
      });
      sync();
    };
    try {
      await Promise.all([...this.querySelectorAll("img")].map(image => image.decode()));
    } catch {
      if (!signal.aborted) this.setAttribute("data-static", "");
      return;
    }
    if (signal.aborted) return;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(this);
    signal.addEventListener("abort", () => {
      observer.disconnect();
      clear();
    });
    reduced.addEventListener("change", setup, { signal });
    document.addEventListener("visibilitychange", sync, { signal });
    setup();
  }
  disconnectedCallback() {
    this.controller?.abort();
  }
}
if (!customElements.get("translation-voyage")) customElements.define("translation-voyage", TranslationVoyage);
