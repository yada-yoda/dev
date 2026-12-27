// ============================================================
// RemodelHQ — Inspirations tab
//
// Room by room: one real photo of the room as it is, next to AI-made
// versions of how it could look. The pictures are made in ChatGPT by the
// owner; this tab writes the prompt, keeps the results, and builds the
// contractor's private link. Nothing here calls a paid service.
// ============================================================

import * as store from "./store.js?v=0.8.0";
import * as media from "./media.js?v=0.8.0";
import { sliderHtml, fillSlider } from "./slider.js?v=0.8.0";

const STYLES = [
  "Warm modern, light wood and white",
  "Dark and moody, deep color and brass",
  "Bright and simple, white and grey",
  "Farmhouse, natural wood and black metal",
  "Mid-century, walnut and muted color",
  "Industrial, brick, concrete and steel"
];

const LINK_LENGTHS = [
  { days: 7, label: "1 week" },
  { days: 14, label: "2 weeks" },
  { days: 30, label: "30 days" }
];

const selected = {};               // roomId -> concept id on screen
const promptKey = (roomId) => `rhq_prompt_${roomId}`;

/** Shared app helpers (toast, modal and so on) are passed in by app.js. */
let ui = null;
let data = null;

export async function viewInspirations(host, roomId, helpers) {
  ui = helpers;
  const { esc, state } = ui;
  const ws = state.ws;
  const mayShare = store.canManageMembers(ws.myRole);

  host.innerHTML = `
    <div class="view-head">
      <div class="grow">
        <h1>Inspirations</h1>
        <p>Your rooms as they are now, next to how they could look.</p>
      </div>
      ${mayShare ? `<button class="btn btn-sec" id="btn-share">Share with contractor</button>` : ""}
    </div>
    <div id="insp-body"><div class="loading">Loading rooms…</div></div>`;

  try {
    const [rooms, items, concepts] = await Promise.all([
      store.loadRooms(ws.id), store.loadMedia(ws.id), store.loadConcepts(ws.id)
    ]);
    // A slower, older request must not draw over the room picked since.
    if (state.route !== "inspirations" || state.routeId !== roomId || state.ws !== ws) return;
    state.rooms = rooms;
    data = { rooms: [...rooms], items, concepts };
  } catch (err) {
    const body = document.getElementById("insp-body");
    if (body) body.innerHTML = `<div class="error-box">${esc(store.describeError(err))}</div>`;
    return;
  }

  // Versions outlive a deleted room rather than vanishing without a word.
  const known = new Set(data.rooms.map((r) => r.id));
  for (const id of new Set(data.concepts.map((c) => c.roomId))) {
    if (!known.has(id)) data.rooms.push({ id, name: "Deleted room" });
  }

  document.getElementById("btn-share")?.addEventListener("click", promptShare);

  const body = document.getElementById("insp-body");
  if (!data.rooms.length) {
    body.innerHTML = `
      <div class="empty">
        <h3>Add your rooms first</h3>
        <p>Inspirations are kept room by room, so there needs to be at least one room.</p>
        <a class="btn" href="#/rooms">Go to Rooms</a>
      </div>`;
    return;
  }

  const room = data.rooms.find((r) => r.id === roomId)
    || data.rooms.find((r) => r.id === localStorage.getItem("rhq_insp_room"))
    || data.rooms[0];
  localStorage.setItem("rhq_insp_room", room.id);
  drawRoom(body, room);
}

const conceptsOf = (room) => data.concepts.filter((c) => c.roomId === room.id);
const mediaItem = (id) => data.items.find((i) => i.id === id) || null;
/** The newest before photo is the room's current one; loadMedia sorts by date. */
const beforesOf = (room) => data.items.filter((i) => i.roomId === room.id && i.category === "before");
const beforeOf = (room) => beforesOf(room)[0] || null;

function countLabel(room) {
  const n = conceptsOf(room).length;
  if (n) return `${n} version${n === 1 ? "" : "s"}`;
  return beforeOf(room) ? "Before photo only" : "No photo yet";
}

function sizeOf(room) {
  if (!room.lengthFt || !room.widthFt) return "";
  return `The room is about ${room.lengthFt} by ${room.widthFt} feet${
    room.ceilingFt ? `, and the ceiling is ${room.ceilingFt} feet high` : ""}.`;
}

async function pictureUrl(item) {
  if (!item) throw new Error("missing picture");
  const cached = media.cachedUrl(item.id);
  if (cached) return cached;
  const bytes = await store.loadFullImage(ui.state.ws.id, item.id);
  if (!bytes) throw new Error("missing picture");
  return media.toObjectUrl(item.id, bytes, item.contentType);
}

function drawRoom(body, room) {
  const { esc, state } = ui;
  const mayEdit = store.canEdit(state.ws.myRole);
  const list = conceptsOf(room);
  const before = beforeOf(room);
  const current = list.find((c) => c.id === selected[room.id])
    || list.find((c) => c.status === "favorite") || list[0] || null;
  if (current) selected[room.id] = current.id;
  // A version keeps the photo it was made from, so a newer before photo
  // taken from another angle does not knock older versions out of line.
  const base = current ? (mediaItem(current.beforeId) || before) : before;

  body.innerHTML = `
    <div class="insp">
      <nav class="insp-rooms" aria-label="Rooms">
        ${data.rooms.map((r) => `
          <a href="#/inspirations/${esc(r.id)}" ${r.id === room.id ? 'class="on" aria-current="true"' : ""}>
            <span class="wrap-any">${esc(r.name)}</span><small>${countLabel(r)}</small></a>`).join("")}
      </nav>
      <section aria-label="${esc(room.name)}">
        <h2 class="wrap-any insp-title">${esc(room.name)}</h2>
        ${current && base ? sliderHtml(room.name, base) : ""}
        ${current && !base ? `<p class="error-box">The before photo for this version was deleted. Add a new one to compare again.</p>` : ""}
        ${!current && base ? `<div class="ba ba-single" style="aspect-ratio:${base.width || 3}/${base.height || 2};max-width:calc(74vh * ${base.width || 3} / ${base.height || 2})">
            <img class="ba-after" id="insp-only" alt="${esc(room.name)} as it is now"><span class="ba-tag ba-tag-l">Before</span></div>` : ""}
        ${!current && !base ? `
          <div class="empty insp-empty">
            <h3>Start with a photo of this room</h3>
            <p>Stand in a corner or doorway and get as much of the room in as you can.
               Every version is made from this photo.</p>
            ${mayEdit ? `<button class="btn" data-act="before">Add before photo</button>` : ""}
          </div>` : ""}
        ${list.length ? `<div class="insp-vers" role="group" aria-label="Versions">
          ${list.map((c) => `
            <button type="button" class="insp-ver ${c.status === "rejected" ? "is-rejected" : ""}"
                    data-pick="${esc(c.id)}" aria-pressed="${c.id === current.id}">
              <span class="tile-img" data-thumb="${esc(c.mediaId)}"></span>
              <span class="insp-ver-t wrap-any">${esc(c.name)}<small class="st-${c.status}">${store.conceptStatusLabel(c.status)}</small></span>
            </button>`).join("")}</div>` : ""}
        ${current || base ? `
          <div class="insp-under">
            <div>${current ? fieldsHtml(current, mayEdit) : `
              <h3>No versions yet</h3>
              <p class="muted">Get a prompt written for this room, use it in ChatGPT with this
                 photo, then upload the picture it makes.</p>`}</div>
            ${mayEdit ? `<div>
              ${current ? `<h3>Try another look</h3>
                <p class="muted insp-gap">The prompt is written from this room's size, the style you
                   pick and what you want changed.</p>` : ""}
              <div class="insp-actions">
                <button class="btn" data-act="prompt">Write a ChatGPT prompt</button>
                ${before ? `<button class="btn btn-sec" data-act="version">Upload a version</button>` : ""}
                <button class="btn btn-ghost" data-act="before">${before ? "Use a new before photo" : "Add before photo"}</button>
              </div>
              <p class="muted insp-fine">AI concepts are for ideas only. They are not to scale.</p>
            </div>` : ""}
          </div>` : ""}
      </section>
    </div>
    <input type="file" id="insp-file" accept="image/*" class="hidden">`;

  if (current && base) {
    fillSlider(body.querySelector(".ba"),
      () => pictureUrl(base), () => pictureUrl(mediaItem(current.mediaId)));
  } else if (base) {
    pictureUrl(base).then((url) => {
      const img = body.querySelector("#insp-only");
      if (img) img.src = url;
    }).catch(() => ui.toast("The before photo could not be loaded.", "bad"));
  }
  ui.hydrateThumbs();
  wireRoom(body, room, current);
}

function fieldsHtml(c, mayEdit) {
  const { esc } = ui;
  return `
    <div class="field">
      <label for="insp-status">What do you think of "${esc(c.name)}"?</label>
      <select id="insp-status" ${mayEdit ? "" : "disabled"}>
        ${store.CONCEPT_STATUSES.map((s) =>
          `<option value="${s.value}" ${c.status === s.value ? "selected" : ""}>${s.label}</option>`).join("")}
      </select>
      <span class="hint">One favorite per room. Favorites are what your contractor can see.</span>
    </div>
    <div class="field">
      <label for="insp-note">What to keep, what to change</label>
      <textarea id="insp-note" maxlength="2000" ${mayEdit ? "" : "disabled"}
        placeholder="Example: keep the vanity and the open shower, but not the black fixtures">${esc(c.note || "")}</textarea>
      <span class="hint">Your contractor sees this note if you share this version. Leave prices out.</span>
    </div>
    ${c.prompt ? `<details class="insp-prompt"><summary>Prompt used for this version</summary>
      <p class="wrap-any">${esc(c.prompt)}</p>
      <button class="btn btn-sec btn-sm" data-act="copy-used">Copy prompt</button></details>` : ""}
    ${mayEdit ? `<div class="row-actions">
      <button class="btn btn-ghost btn-sm" data-act="rename">Rename</button>
      <button class="btn btn-ghost btn-sm" data-act="delete">Delete version</button></div>` : ""}`;
}

function wireRoom(body, room, current) {
  const { toast, state } = ui;
  const wsId = state.ws.id;
  const redraw = () => drawRoom(body, room);
  const fail = (err) => toast(store.describeError(err), "bad");

  body.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
    selected[room.id] = b.dataset.pick;
    redraw();
    body.querySelector(`[data-pick="${CSS.escape(b.dataset.pick)}"]`)?.focus({ preventScroll: true });
  }));

  const status = body.querySelector("#insp-status");
  status?.addEventListener("change", async () => {
    const next = status.value;
    try {
      const demote = next === "favorite"
        ? conceptsOf(room).filter((c) => c.status === "favorite" && c.id !== current.id) : [];
      await store.setConceptStatus(wsId, current.id, next, demote.map((c) => c.id));
      demote.forEach((c) => { c.status = "considering"; });
      current.status = next;
      toast(next === "favorite" ? `"${current.name}" is your favorite for this room.` : "Saved.");
      redraw();
    } catch (err) { status.value = current.status; fail(err); }
  });

  const note = body.querySelector("#insp-note");
  note?.addEventListener("change", async () => {
    current.note = note.value;     // kept in memory first, so a redraw cannot lose it
    try { await store.updateConcept(wsId, current.id, { note: note.value }); toast("Note saved."); }
    catch (err) { fail(err); }
  });

  const file = body.querySelector("#insp-file");
  let purpose = "";
  file.addEventListener("change", () => {
    const f = file.files?.[0];
    file.value = "";
    if (!f) return;
    if (purpose === "before") addBefore(room, f);
    else promptVersion(room, f);
  });

  body.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
    const act = b.dataset.act;
    if (act === "before" || act === "version") { purpose = act; file.click(); }
    else if (act === "prompt") promptBuilder(room);
    else if (act === "copy-used") copyText(current.prompt, "Prompt copied.");
    else if (act === "rename") promptRename(current, redraw);
    else if (act === "delete") confirmDelete(room, current);
  }));
}

async function copyText(text, done) {
  try { await navigator.clipboard.writeText(text); ui.toast(done); return true; }
  catch { return false; }
}

async function addBefore(room, file) {
  ui.toast("Adding photo…");
  try {
    const processed = await media.processImage(file);
    await store.saveMedia(ui.state.ws.id, processed, {
      category: "before", caption: "", roomId: room.id, tags: [], fileName: file.name
    });
    ui.track("inspiration_before_add");
    ui.toast(conceptsOf(room).length
      ? "Before photo added. Your next version will use it." : "Before photo added.");
    ui.rerender();
  } catch (err) { ui.toast(store.describeError(err), "bad"); }
}

// ---------- prompt builder ----------
function buildPrompt(room, style, want) {
  return [
    `Edit the attached photo of my ${room.name.trim().toLowerCase()} to show it remodeled.`,
    `Keep exactly the same: camera angle, picture shape, room shape, ceiling height, and the position of the walls, windows and doors. ${sizeOf(room)}`.trim(),
    `Style: ${style || "[pick a style above]"}.\nWhat I want: ${want.trim() || "[say what to change]"}`,
    "Make it look like a real photo in natural light. Do not add people, text or logos. Do not make the room look bigger than it is."
  ].join("\n\n");
}

function promptBuilder(room) {
  const { esc, openModal, showModalError, track } = ui;
  const body = openModal({
    title: `Prompt for ${room.name}`,
    confirmText: "Copy prompt",
    body: `
      <div class="field">
        <label for="pb-style">Style</label>
        <select id="pb-style" class="needs-choice">
          <option value="">Choose a style</option>
          ${STYLES.map((s) => `<option>${esc(s)}</option>`).join("")}
          <option value="own">My own words</option>
        </select>
      </div>
      <div class="field hidden" id="pb-own-wrap">
        <label for="pb-own">Describe the style</label>
        <input type="text" id="pb-own" maxlength="200" autocomplete="off" placeholder="Example: Spanish, white plaster and terracotta">
      </div>
      <div class="field">
        <label for="pb-want">What do you want to change?</label>
        <textarea id="pb-want" maxlength="1500" placeholder="Example: walk-in shower instead of the tub, one long vanity"></textarea>
      </div>
      <div class="field">
        <label for="pb-out">Your prompt</label>
        <textarea id="pb-out" class="insp-out" readonly></textarea>
        <span class="hint">Paste it into ChatGPT with your before photo, then come back and upload the picture it makes.</span>
      </div>`,
    onConfirm: async () => {
      if (!styleValue()) { showModalError("Choose a style first."); return false; }
      if (!want.value.trim()) { showModalError("Say what you want to change."); return false; }
      localStorage.setItem(promptKey(room.id), out.value);
      track("inspiration_prompt_copy");
      if (await copyText(out.value, "Prompt copied. Paste it into ChatGPT with your photo.")) return true;
      out.focus(); out.select();
      showModalError("Your browser blocked copying. The prompt is selected, so copy it by hand.");
      return false;
    }
  });
  const [style, own, want, out] = ["#pb-style", "#pb-own", "#pb-want", "#pb-out"].map((s) => body.querySelector(s));
  const styleValue = () => (style.value === "own" ? own.value.trim() : style.value);
  const update = () => {
    style.classList.toggle("needs-choice", !style.value);
    body.querySelector("#pb-own-wrap").classList.toggle("hidden", style.value !== "own");
    out.value = buildPrompt(room, styleValue(), want.value);
  };
  style.addEventListener("change", update);
  own.addEventListener("input", update);
  want.addEventListener("input", update);
  update();
}

// ---------- versions ----------
async function promptVersion(room, file) {
  const { esc, openModal, showModalError, toast, track, fmtDate } = ui;
  const befores = beforesOf(room);
  let base = befores[0];
  const body = openModal({
    title: "Add this version",
    confirmText: "Add version",
    body: `
      <img class="insp-preview" alt="The picture you picked">
      <p class="insp-shape hidden" role="status"></p>
      ${befores.length > 1 ? `<fieldset class="field insp-bases"><legend>Which photo was it made from?</legend>
        ${befores.map((b, i) => `<label><input type="radio" name="nv-base" value="${i}" ${i ? "" : "checked"}>
          <span class="tile-img" data-thumb="${esc(b.id)}"></span>
          <span>${esc(fmtDate(b.takenAt || b.createdAt))}${i ? "" : ", newest"}</span></label>`).join("")}
      </fieldset>` : ""}
      <div class="field">
        <label for="nv-name">Name it</label>
        <input type="text" id="nv-name" maxlength="80" autocomplete="off" placeholder="Light oak">
        <span class="hint">A short name you and your contractor can both use.</span>
      </div>
      <div class="field">
        <label for="nv-prompt">Prompt used (optional)</label>
        <textarea id="nv-prompt" maxlength="4000">${esc(localStorage.getItem(promptKey(room.id)) || "")}</textarea>
        <span class="hint">Kept with the picture so you can adjust it and try again.</span>
      </div>`,
    onConfirm: async () => {
      const name = body.querySelector("#nv-name").value.trim();
      if (!name) { showModalError("Give this version a name."); return false; }
      const processed = await media.processImage(file);
      const id = await store.createConcept(ui.state.ws.id, processed, {
        roomId: room.id, roomName: room.name, beforeId: base.id, name,
        prompt: body.querySelector("#nv-prompt").value, fileName: file.name
      });
      selected[room.id] = id;
      track("inspiration_version_add");
      toast("Version added.");
      ui.rerender();
    }
  });
  const img = body.querySelector(".insp-preview");
  const url = URL.createObjectURL(file);
  const checkShape = () => {
    if (!img.naturalWidth) return;
    const picture = img.naturalWidth / img.naturalHeight;
    const photo = (base.width || 3) / (base.height || 2);
    const warn = body.querySelector(".insp-shape");
    const differs = Math.abs(picture / photo - 1) > 0.06;
    warn.classList.toggle("hidden", !differs);
    if (differs) {
      warn.textContent = "This picture is a different shape than your before photo, so its edges get cropped and the two may not line up exactly. You can ask ChatGPT to match the shape of your photo.";
    }
  };
  img.addEventListener("load", () => { URL.revokeObjectURL(url); checkShape(); });
  body.querySelectorAll('[name="nv-base"]').forEach((r) =>
    r.addEventListener("change", () => { base = befores[+r.value]; checkShape(); }));
  if (befores.length > 1) ui.hydrateThumbs();
  img.addEventListener("error", () => showModalError("That file could not be read as an image."));
  img.src = url;
}

function promptRename(concept, redraw) {
  const { esc, openModal, showModalError, toast, state } = ui;
  const body = openModal({
    title: "Rename version", confirmText: "Save",
    body: `<div class="field"><label for="rn-name">Name</label>
      <input type="text" id="rn-name" maxlength="80" autocomplete="off" value="${esc(concept.name)}"></div>`,
    onConfirm: async () => {
      const name = body.querySelector("#rn-name").value.trim();
      if (!name) { showModalError("Give this version a name."); return false; }
      await store.updateConcept(state.ws.id, concept.id, { name });
      concept.name = name;
      toast("Renamed.");
      redraw();
    }
  });
}

function confirmDelete(room, concept) {
  ui.confirmDialog({
    title: "Delete this version?",
    message: `"${concept.name}" and its AI picture will be deleted, including from Photos. This cannot be undone. To keep it on record, mark it Rejected instead.`,
    confirmText: "Delete version",
    onConfirm: async () => {
      await store.deleteConcept(ui.state.ws.id, concept);
      media.forgetObjectUrl(concept.mediaId);
      media.forgetObjectUrl("t_" + concept.mediaId);
      delete selected[room.id];
      ui.toast("Version deleted.");
      ui.rerender();
    }
  });
}

// ---------- contractor link ----------
async function promptShare() {
  const { esc, openModal, showModalError, fmtDate, toast, track, state } = ui;
  if (!data) return;
  const wsId = state.ws.id;
  let links = [];
  try { links = await store.loadShares(wsId); }
  catch (err) { return toast(store.describeError(err), "bad"); }

  const ready = data.rooms.map((room) => {
    const c = conceptsOf(room).find((x) => x.status === "favorite");
    const after = c && mediaItem(c.mediaId);
    const before = c && (mediaItem(c.beforeId) || beforeOf(room));
    return after && before ? { room, c, before, after } : null;
  }).filter(Boolean);

  const body = openModal({
    title: "Share with contractor",
    confirmText: "Create link",
    hideConfirm: !ready.length,
    body: `
      ${ready.length ? `
        <fieldset class="field insp-checks"><legend>Rooms to include</legend>
          ${ready.map((r, i) => `<label class="check-row"><input type="checkbox" value="${i}" checked>
            <span class="wrap-any">${esc(r.room.name)}: ${esc(r.c.name)}</span></label>`).join("")}
        </fieldset>
        <div class="field">
          <label for="sh-days">Link stops working after</label>
          <select id="sh-days">${LINK_LENGTHS.map((l) =>
            `<option value="${l.days}" ${l.days === 14 ? "selected" : ""}>${l.label}</option>`).join("")}</select>
        </div>
        <p class="muted">It shows the before photo, your favorite and its note for each room. No
           prices, no budget, no other versions. Anyone who has the link can open it until it
           stops working, so send it only to your contractor.</p>
        <p class="muted" id="sh-progress" role="status"></p>`
      : `<p>Mark a version as <strong>Favorite</strong> first. Favorites are the only thing a contractor link shows.</p>`}
      ${links.length ? `<h3 class="insp-links-h">Links you have made</h3><ul class="insp-links">
        ${links.map((l) => `<li>
          <span class="wrap-any">${esc(l.rooms.map((r) => r.name).join(", "))}
            <small>${l.expiresAt > new Date() ? `Works until ${esc(fmtDate(l.expiresAt))}` : `Stopped working ${esc(fmtDate(l.expiresAt))}`}</small></span>
          <span class="row-actions">
            ${l.expiresAt > new Date() ? `<button class="btn btn-sec btn-sm" data-copy="${esc(l.id)}">Copy link</button>` : ""}
            <button class="btn btn-ghost btn-sm" data-off="${esc(l.id)}">${l.expiresAt > new Date() ? "Turn off" : "Remove"}</button>
          </span></li>`).join("")}</ul>` : ""}`,
    onConfirm: async () => {
      const picked = [...body.querySelectorAll(".insp-checks input:checked")].map((i) => ready[+i.value]);
      if (!picked.length) { showModalError("Tick at least one room."); return false; }
      const progress = body.querySelector("#sh-progress");
      const id = await store.createShare(wsId, picked.map((p) => ({
        name: p.room.name, look: p.c.name, note: p.c.note || "", before: p.before, after: p.after
      })), Number(body.querySelector("#sh-days").value),
      (n, total) => { progress.textContent = `Copying pictures, ${n} of ${total}…`; });
      track("inspiration_link_create");
      setTimeout(() => showLink(id), 0);      // after this modal has closed itself
    }
  });

  body.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    const url = store.shareUrl(b.dataset.copy);
    if (!await copyText(url, "Link copied.")) showLink(b.dataset.copy);
  }));
  body.querySelectorAll("[data-off]").forEach((b) => b.addEventListener("click", () => {
    ui.confirmDialog({
      title: "Turn off this link?",
      message: "It stops working right away for anyone who has it. Your own pictures and notes are not touched.",
      confirmText: "Turn off",
      onConfirm: async () => { await store.deleteShare(b.dataset.off); toast("Link turned off."); }
    });
  }));
}

function showLink(id) {
  const { esc, openModal, showModalError } = ui;
  const url = store.shareUrl(id);
  const body = openModal({
    title: "Your contractor link is ready",
    confirmText: "Copy link",
    body: `<div class="field"><label for="sl-url">Link</label>
        <input type="text" id="sl-url" readonly value="${esc(url)}"></div>
      <p><a href="${esc(url)}" target="_blank" rel="noopener">Open it to see what they will see</a></p>
      <p class="muted">The link keeps the pictures and notes as they are now. If you change
         something, make a new link and turn this one off.</p>`,
    onConfirm: async () => {
      if (await copyText(url, "Link copied.")) return true;
      const box = body.querySelector("#sl-url");
      box.focus(); box.select();
      showModalError("Your browser blocked copying. The link is selected, so copy it by hand.");
      return false;
    }
  });
}
