// Share button, business section and owner's Admin page
const SITE = "https://vaystaview.github.io/vaystaviews/";
const SHARE = "👀 Need more people watching your Status?\n💼 Selling something? Put your business in front of more contacts!\n\n🚀 Join VaystaViews!\n✅ FREE to join\n📲 Drop your number before the closing time\n📥 Download the contact file when it's released\n⚡ Save all the contacts at once\n\n🔥 More contacts, more views, more chances to sell!\n\n👉 " + SITE;
let info = { notice: "", advert: "" }, people = [];
const box = "rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2";
const inp = "w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm";
const btn = "rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-semibold cursor-pointer";

async function shareSite() {
  try {
    if (navigator.share) await navigator.share({ text: SHARE });
    else { await navigator.clipboard.writeText(SHARE); toast("Message copied. Paste it anywhere."); }
  } catch (e) { if (e.name !== "AbortError") toast("Could not share.", "err"); }
}
async function loadInfo() {
  const { data, error } = await db.rpc("site_info");
  if (error) return;
  info = data;
  state.schedule = { open: data.open, close: data.close, release: data.release };
  render();
}
async function loadPeople() {
  const { data, error } = await db.rpc("admin_data");
  if (error) return toast(esc(error.message), "err");
  people = data;
  render();
}
async function adminDo(action, id) {
  let value = null;
  if (action === "name" || action === "phone") { value = prompt("New " + action); if (!value) return; }
  if (action === "delete" && !confirm("Delete this member for good?")) return;
  const { error } = await db.rpc("admin_action", { p_action: action, p_user: id, p_value: value });
  if (error) return toast(esc(error.message), "err");
  toast("Done.");
  loadPeople();
}
async function saveSettings(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const { error } = await db.rpc("admin_settings", { p_open: f.open, p_close: f.close, p_release: f.release, p_notice: f.notice, p_advert: f.advert });
  if (error) return toast(esc(error.message), "err");
  toast("Saved.");
  loadInfo();
}
renderAdmin = () => `<div class="space-y-3">
  <div class="${box}"><h1 class="text-lg font-extrabold">👑 Owner's Admin</h1>
    <p class="text-xs">Members: ${people.length} · Joined this list: ${people.filter((m) => m.today).length} · Banned: ${people.filter((m) => m.banned).length}</p></div>
  <form onsubmit="saveSettings(event)" class="${box}">
    ${[["open", "Opens"], ["close", "Closes"], ["release", "Releases"]].map(([k, l]) => `<label class="block text-xs">${l} (Nigeria time)<input type="time" name="${k}" value="${state.schedule[k]}" class="${inp}"/></label>`).join("")}
    <label class="block text-xs">Announcement<input name="notice" value="${esc(info.notice)}" class="${inp}"/></label>
    <label class="block text-xs">Business advert<input name="advert" value="${esc(info.advert)}" class="${inp}"/></label>
    <button class="${btn}">Save</button></form>
  ${people.map((m) => `<div class="${box}">
    <div class="text-sm font-bold">${esc(m.name)} ${m.banned ? "🚫" : ""} ${m.today ? "✅" : ""}</div>
    <div class="text-xs">${esc(m.email)}<br>${esc(m.phone || "No number yet")} · ${m.days} days joined</div>
    <div class="flex flex-wrap gap-2">${[[m.banned ? "unban" : "ban", m.banned ? "Unban" : "Ban"], ["remove", "Remove from list"], ["name", "Edit name"], ["phone", "Edit number"], ["delete", "Delete"]].map(([a, l]) => `<button onclick="adminDo('${a}','${m.id}')" class="${btn}">${l}</button>`).join("")}</div></div>`).join("")}
</div>`;

const priorRender = render;
render = function () {
  priorRender();
  const app = document.getElementById("app");
  app.querySelectorAll("div").forEach((d) => {
    if (d.textContent.trim() === "Your password for this list") d.parentElement.insertAdjacentHTML("beforeend", `<p class="mt-2 text-xs">Keep this password safe. You'll need it to download the VCF contact file when it's ready.</p>`);
  });
  const header = app.querySelector("header");
  if (info.notice && header) header.insertAdjacentHTML("afterend", `<div class="${box} mb-4 text-sm">📢 ${esc(info.notice)}</div>`);
  if (state.route !== "home" && state.route !== "dashboard") return;
  app.insertAdjacentHTML("beforeend", `<div class="mt-4 space-y-3">
    <button onclick="shareSite()" class="w-full rounded-2xl sh-green px-5 py-4 text-sm font-extrabold cursor-pointer">🚀 Share with friends</button>
    ${info.advert ? `<div class="${box}"><p class="text-xs">Sponsored</p><p class="text-sm font-semibold">${esc(info.advert)}</p></div>` : ""}
    <div class="rounded-3xl sh-dark-card p-6 space-y-2"><h2 class="text-xl font-extrabold">💼 For business owners</h2>
      <p class="text-sm">Selling something? Grow your Status audience, or advertise your business here.</p>
      <a href="mailto:vaystaviews@gmail.com?subject=Advertise%20on%20VaystaViews" class="inline-block rounded-xl bg-emerald-500 text-neutral-950 px-4 py-2 text-xs font-bold">Contact us</a></div></div>`);
};
const priorGo = go;
go = (route) => { priorGo(route); if (db) { loadInfo(); if (state.route === "admin") loadPeople(); } };
if (db) loadInfo(); else render();
