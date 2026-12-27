// ============================================================
// RemodelHQ — the page a contractor link opens
//
// No sign-in, no menu, no analytics. The link's id sits after the # so it is
// never sent to the web server or written to its logs. Everything shown is a
// copy made when the link was created; this page has no way to ask for
// anything else, and the database rules would refuse if it did.
// ============================================================

import { firestore } from "./firebase-config.js?v=0.8.1";
import { sliderHtml, fillSlider } from "./slider.js?v=0.8.1";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const root = document.getElementById("share");

function message(title, text) {
  root.innerHTML = `<div class="empty share-msg"><h1>${title}</h1><p>${text}</p></div>`;
}

async function open() {
  const id = location.hash.slice(1);
  if (!/^[A-Za-z0-9]{20,40}$/.test(id)) {
    return message("This link is not complete", "Ask the person who sent it to copy the whole link and send it again.");
  }

  let db, m, share, sizes;
  try {
    ({ db, m } = await firestore());
    const snap = await m.getDoc(m.doc(db, "shares", id));
    if (!snap.exists()) throw { code: "permission-denied" };
    share = snap.data();
  } catch (err) {
    if (err?.code === "permission-denied") {
      return message("This link no longer works", "It has expired or been turned off. Ask the person who sent it for a new one.");
    }
    return message("The page could not be loaded", "Check your internet connection, then reload this page.");
  }

  const until = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" })
    .format(share.expiresAt.toDate());
  root.innerHTML = `
    <header class="view-head">
      <div class="grow"><h1>Remodel ideas</h1><p>Shared with you. This link works until ${esc(until)}.</p></div>
      <button class="btn btn-sec no-print" id="share-print">Print or save as PDF</button>
    </header>
    <p class="share-warn">The "AI concept" pictures show the look we want. They are not to scale and
      are not drawings to build from. Please measure on site.</p>
    ${share.rooms.map((r) => `
      <section class="share-room">
        <h2 class="wrap-any">${esc(r.name)}</h2>
        <p class="muted wrap-any">${esc(r.look)}</p>
        ${sliderHtml(r.name, { width: r.width, height: r.height })}
        ${r.note ? `<p class="share-note wrap-any"><strong>What we want:</strong> ${esc(r.note)}</p>` : ""}
      </section>`).join("")}`;
  document.getElementById("share-print").addEventListener("click", () => window.print());

  const picture = async (key) => {
    const snap = await m.getDoc(m.doc(db, "shares", id, "images", key));
    if (!snap.exists()) throw new Error("missing picture");
    const d = snap.data();
    return URL.createObjectURL(new Blob([d.data.toUint8Array()], { type: d.type || "image/webp" }));
  };
  document.querySelectorAll(".share-room .ba").forEach((el, i) =>
    fillSlider(el, () => picture(`b${i}`), () => picture(`c${i}`)));
}

window.addEventListener("hashchange", () => location.reload());
open();
