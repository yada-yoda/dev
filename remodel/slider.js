// ============================================================
// RemodelHQ — before / AI concept slider
//
// Shared by the Inspirations tab and the contractor's page so both show a
// room the same way. A real range input sits over the picture, which is what
// makes it work with a mouse, a finger and the arrow keys alike.
// ============================================================

const escAttr = (v) => String(v ?? "")
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** @param size width and height of the before photo, which sets the frame */
export function sliderHtml(roomName, size) {
  const w = Number(size?.width) || 3;
  const h = Number(size?.height) || 2;
  return `
    <div class="ba is-loading" style="aspect-ratio:${w}/${h};max-width:calc(74vh * ${w} / ${h})">
      <img class="ba-after" alt="AI concept for ${escAttr(roomName)}">
      <img class="ba-before" alt="${escAttr(roomName)} as it is now">
      <input type="range" min="0" max="100" value="50"
             aria-label="Compare ${escAttr(roomName)} before with the AI concept">
      <span class="ba-line" aria-hidden="true"><span class="ba-knob">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
             stroke-linecap="round" stroke-linejoin="round"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg>
      </span></span>
      <span class="ba-tag ba-tag-l">Before</span>
      <span class="ba-tag ba-tag-r">AI concept</span>
      <span class="ba-msg" role="status">Loading pictures…</span>
    </div>`;
}

/**
 * Loads both pictures into a slider.
 * @param loadBefore, loadAfter functions returning a promise of an image URL
 */
export async function fillSlider(el, loadBefore, loadAfter) {
  if (!el) return;
  const range = el.querySelector("input");
  range.addEventListener("input", () => el.style.setProperty("--p", range.value + "%"));
  try {
    const [before, after] = await Promise.all([loadBefore(), loadAfter()]);
    el.querySelector(".ba-before").src = before;
    el.querySelector(".ba-after").src = after;
    el.classList.remove("is-loading");
  } catch (err) {
    console.warn("slider pictures failed:", err?.code || err);
    el.querySelector(".ba-msg").textContent =
      "A picture could not be loaded. It may have been deleted, or the connection dropped.";
  }
}
