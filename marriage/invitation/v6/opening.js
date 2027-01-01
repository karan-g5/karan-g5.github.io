const cover = document.querySelector(".cover");
const button = cover.querySelector("button");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function dismiss() {
  cover.close();
  cover.remove();
}

if (cover.showModal && !location.hash && !scrollY) {
  cover.showModal();
  cover.addEventListener("cancel", () => cover.remove());
  button.addEventListener("click", () => {
    // Extra taps must not cut the opening short.
    if (cover.classList.contains("opening")) return;
    if (reduced.matches) {
      dismiss();
      return;
    }
    cover.classList.add("opening");
    // Wait for the hinges, flap and glow, including their staggered delays.
    const motion = cover.getAnimations({ subtree: true })
      .filter(animation => animation.effect.getTiming().iterations !== Infinity);
    Promise.allSettled(motion.map(animation => animation.finished)).then(dismiss);
  });
}
