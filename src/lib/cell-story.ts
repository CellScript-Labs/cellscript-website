// Every moving layer uses the same 1000 × 800 projection as the still.
type Pose = [time: number, x: number, y: number, opacity?: number];
type Track = (part: string, poses: Pose[]) => void;
const duration = 4600;
const glide = "cubic-bezier(0.77, 0, 0.175, 1)";
const at = (offset: number, x: number, y: number, opacity = 1): Keyframe => ({
  offset, transform: `translate3d(${x / 10}%, ${y / 8}%, 0)`, opacity,
});

function pool(step: number, move: Track) {
  // One transaction viewed from the order, pool and settlement sides.
  if (step === 0) {
    move("blue", [[0,0,0], [.56,0,-101], [1,0,-96]]);
    move("silver", [[0,0,0], [.16,0,0], [.72,0,-75], [1,0,-70]]);
  } else if (step === 1) {
    move("blue", [[0,0,-96], [.29,0,0], [1,0,0]]);
    move("offer", [[0,-142,-76,0], [.22,-90,-80], [.62,0,-32], [1,0,-32]]);
    move("silver", [[0,0,-70], [.23,0,0], [.42,0,0], [.92,29,-56], [1,29,-56]]);
  } else {
    move("offer", [[0,0,-32], [.16,0,-32], [.83,-98,-83], [1,-98,-83]]);
    move("silver", [[0,29,-56], [.18,29,-56], [.82,98,-65], [1,98,-65]]);
  }
}

const paymentInterval = .25;
const paymentDuration = .46;
const liftDelay = .016;

function fiber(story: HTMLElement, step: number, move: Track, run: (el: Element, frames: Keyframe[]) => void) {
  if (step === 0) {
    move("sender", [[0,0,-42], [.55,0,0], [1,0,0]]);
    move("receiver", [[0,0,-36], [.61,0,0], [1,0,0]]);
    move("bridge", [[0,0,0,.24], [.18,0,0,.35], [.84,0,0,1], [1,0,0,1]]);
  } else if (step === 2) {
    move("sender", [[0,0,0], [.15,0,0], [.78,0,-57], [1,0,-57]]);
    move("receiver", [[0,0,0], [.23,0,0], [.86,0,-49], [1,0,-49]]);
    move("bridge", [[0,0,0,1], [.15,0,0,1], [.78,0,0,.14], [1,0,0,.14]]);
  }

  // Switch both balances at the exact moment each cube reaches the far end.
  if (step === 1) {
    const boundaries = [0, ...[0, 1, 2].map(i => liftDelay + paymentDuration + i * paymentInterval), 1];
    story.querySelectorAll<HTMLElement>("[data-balance]").forEach(el => {
      const index = Number(el.dataset.balance);
      run(el, boundaries.map((offset, i) => ({
        offset, opacity: Math.min(i, 3) === index ? 1 : 0, easing: "steps(1, end)",
      })));
    });
  }
  const path = story.querySelector<SVGPathElement>("[data-route]")!;
  const length = step === 1 ? path.getTotalLength() : 0;
  const origin = path.getPointAtLength(0);
  const target = path.getPointAtLength(length);
  const centers = [[127, 401], [265, 392], [205, 431]];
  const dx = 608.125;
  const dy = -236.875;
  story.querySelectorAll("[data-part=payment]").forEach((el, index) => {
    if (step === 0) {
      run(el, [{ ...at(0, 0, -42), easing: glide }, at(.55, 0, 0), at(1, 0, 0)]);
    } else if (step === 2) {
      run(el, [at(0, dx, dy), { ...at(.23, dx, dy), easing: glide }, at(.86, dx, dy - 49), at(1, dx, dy - 49)]);
    } else {
      const [x, y] = centers[index];
      const start = (2 - index) * paymentInterval;
      // Blend the individual slots into a shared route. Ease at lift-off
      // and landing so a cube never jumps or slides across a settled stack.
      const frames = Array.from({ length: 65 }, (_, i) => {
        const u = i / 64;
        const t = u * u * (3 - 2 * u);
        const p = path.getPointAtLength(t * length);
        const entry = Math.max(0, 1 - 4 * t) ** 2;
        const exit = Math.max(0, 4 * t - 3) ** 2;
        return at(start + liftDelay + paymentDuration * u,
          p.x - x + (x - origin.x) * entry + (x + dx - target.x) * exit,
          p.y - y + (y - origin.y) * entry + (y + dy - target.y) * exit - 36 * Math.sin(Math.PI * t) ** 2,
        );
      });
      run(el, [at(0, 0, 0), ...frames, at(1, dx, dy)]);
    }
  });
}

class CellStory extends HTMLElement {
  private cleanup?: () => void;
  connectedCallback() {
    if (this.cleanup) return;
    this.removeAttribute("data-fallback");
    const controller = new AbortController();
    const { signal } = controller;
    const chapters = Array.from(this.querySelectorAll<HTMLButtonElement>("[data-chapter]"));
    const captions = this.querySelectorAll("[data-caption]");
    const play = this.querySelector<HTMLButtonElement>("[data-play]")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const animations: Animation[] = [];
    let step = 0;
    let running = !reduce.matches;
    let inView = true;
    let loaded = false;
    let finished = false;
    let single = false;

    // Keep the current link under the pointer or keyboard focus even at a scene boundary.
    const reading = () => this.querySelector(".contract-link:is(:hover, :focus-visible)");
    const sync = () => {
      this.dataset.state = finished ? "ended" : running ? "playing" : "paused";
      this.toggleAttribute("data-still", reduce.matches);
      const advancing = running && loaded && inView && !document.hidden && !reading();
      for (const animation of animations) {
        if (advancing) animation.play();
        else animation.pause();
      }
    };
    const clear = () => {
      for (const animation of animations) {
        animation.onfinish = null;
        animation.cancel();
      }
      animations.length = 0;
    };
    const run = (el: Element, frames: Keyframe[]) => {
      const animation = el.animate(frames, { duration, fill: "both" });
      animation.pause();
      animations.push(animation);
      return animation;
    };
    const move: Track = (part, poses) => {
      const el = this.querySelector(`[data-part="${part}"]`)!;
      run(el, poses.map(([t, x, y, alpha]) => ({ ...at(t, x, y, alpha), easing: glide })));
    };
    const show = (next: number) => {
      clear();
      step = next;
      finished = false;
      this.dataset.step = String(step);
      chapters.forEach((el, i) => {
        el.setAttribute("aria-pressed", String(i === step));
        captions[i].setAttribute("aria-hidden", String(i !== step));
      });
      if (this.dataset.story === "defi") pool(step, move);
      else fiber(this, step, move, run);
      if (reduce.matches) {
        for (const animation of animations) animation.currentTime = duration;
      } else {
        const bar = chapters[step].querySelector(".story-track i")!;
        const clock = run(bar, [{ transform: "scaleX(.02)" }, { transform: "scaleX(1)" }]);
        clock.onfinish = () => {
          if (signal.aborted || !running || reading()) return;
          if (!single && step + 1 < chapters.length) show(step + 1);
          else {
            running = false;
            finished = true;
            sync();
          }
        };
      }
      sync();
    };
    this.querySelectorAll(".contract-link").forEach(link => {
      for (const event of ["pointerenter", "pointerleave", "focus", "blur"]) {
        link.addEventListener(event, sync, { signal });
      }
    });
    chapters.forEach((el, index) => {
      el.addEventListener("click", () => {
        single = true;
        running = !reduce.matches;
        show(index);
      }, { signal });
    });
    play.addEventListener("click", () => {
      if (finished) {
        running = true;
        single = false;
        show(0);
      } else {
        running = !running;
        sync();
      }
    }, { signal });
    reduce.addEventListener("change", () => {
      running = !reduce.matches;
      single = false;
      show(step);
    }, { signal });
    document.addEventListener("visibilitychange", sync, { signal });
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(this);
    this.cleanup = () => {
      controller.abort();
      observer.disconnect();
      clear();
    };
    show(0);
    const images = Array.from(this.querySelectorAll("img"));
    Promise.allSettled(images.map(img => img.decode())).then(() => {
      if (signal.aborted) return;
      if (images.some(img => !img.naturalWidth)) {
        this.cleanup?.();
        this.setAttribute("data-fallback", "");
        captions.forEach(caption => caption.removeAttribute("aria-hidden"));
        return;
      }
      loaded = true;
      sync();
    });
  }

  disconnectedCallback() {
    this.cleanup?.();
    this.cleanup = undefined;
  }
}

if (!customElements.get("cell-story")) customElements.define("cell-story", CellStory);
