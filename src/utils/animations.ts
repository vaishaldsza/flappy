import gsap from "gsap";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function animateScreenEnter(el: HTMLElement | null): gsap.Context | null {
  if (!el || prefersReducedMotion()) return null;
  return gsap.context(() => {
    gsap.fromTo(
      el,
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "transform" }
    );
  }, el);
}

export function animateCardsStagger(
  container: HTMLElement | null,
  selector = ".stagger-card"
): gsap.Context | null {
  if (!container || prefersReducedMotion()) return null;
  return gsap.context(() => {
    const items = container.querySelectorAll(selector);
    if (items.length === 0) return;
    gsap.fromTo(
      items,
      { opacity: 0, y: 12, scale: 0.96 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.22,
        stagger: 0.04,
        ease: "power2.out",
        clearProps: "transform",
      }
    );
  }, container);
}

export function animateCarouselSnap(el: HTMLElement | null, direction: -1 | 1): void {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(
    el,
    { x: direction * 32, opacity: 0.5 },
    { x: 0, opacity: 1, duration: 0.22, ease: "power2.out", clearProps: "transform" }
  );
}

export function animatePulse(el: HTMLElement | null): void {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(
    el,
    { scale: 1 },
    { scale: 1.07, duration: 0.14, yoyo: true, repeat: 1, ease: "power1.inOut" }
  );
}

export function animateCountUp(
  el: HTMLElement | null,
  target: number,
  prefix = ""
): gsap.core.Tween | null {
  if (!el) return null;
  if (prefersReducedMotion() || target <= 0) {
    el.textContent = `${prefix}${target}`;
    return null;
  }
  const obj = { val: 0 };
  return gsap.to(obj, {
    val: target,
    duration: 0.55,
    ease: "power2.out",
    onUpdate: () => {
      el.textContent = `${prefix}${Math.round(obj.val)}`;
    },
  });
}
