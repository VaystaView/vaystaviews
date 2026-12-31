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

// ☰ Menu and information pages
PROTECTED.push("account");
const para = (title, lines) => `<div class="${box}"><h1 class="text-lg font-extrabold">${title}</h1>${lines.map((l) => `<p class="text-sm leading-relaxed">${l}</p>`).join("")}</div>`;
const PAGES = {
  how: () => para("How it works", ["1. Sign up with your own WhatsApp number.", "2. Join the day's list before closing time and keep your password.", "3. After release, download the VCF contact file.", "<b>iPhone:</b> open the file in Files, then choose to add all contacts.", "<b>Android:</b> open the file with Contacts, or use Import inside your Contacts app.", "Status views usually need both people to have saved each other."]),
  privacy: () => para("Privacy Policy", ["<b>What we collect:</b> your name, email, WhatsApp number and the days you join.", "<b>Who sees it:</b> members who join the same day get your name and number after you consent. The owner can see and manage accounts.", "<b>Where it is kept:</b> our database provider is Supabase and the website is hosted by GitHub.", "<b>How long:</b> until you delete your account. Contact files already downloaded stay on other members' phones and we cannot remove them.", "<b>Your rights:</b> you can ask to see, correct or delete your data, and complain to the Nigeria Data Protection Commission.", "Contact: vaystaviews@gmail.com"]),
  terms: () => para("Terms and rules", ["You must be 18 or older.", "Use only your own WhatsApp number.", "No spam, scams, harassment or illegal adverts.", "Do not sell or repost contact lists.", "Breaking these rules can get your account banned or deleted.", "We do not guarantee any number of Status views. VaystaViews is not part of WhatsApp."]),
  account: () => `<div class="space-y-3">
    <form onsubmit="handleSaveProfile(event)" class="${box}"><h1 class="text-lg font-extrabold">My account</h1>
      <input name="displayName" value="${esc(state.currentUser.displayName)}" class="${inp}"/>
      <input name="email" readonly value="${esc(state.currentUser.email)}" class="${inp}"/>
      <p class="text-xs">WhatsApp: ${esc(mine.registered || "Not set yet")}</p><button class="${btn}">Save name</button></form>
    <div class="${box}"><input id="pw" type="password" placeholder="New password (8+ characters)" class="${inp}"/><button onclick="changePassword()" class="${btn}">Change password</button></div>
    <div class="${box}"><button onclick="deleteMe()" class="${btn} text-red-500">Delete my account</button></div></div>`,
};
async function changePassword() {
  const password = document.getElementById("pw").value;
  if (password.length < 8) return toast("Use at least 8 characters.", "err");
  const { error } = await db.auth.updateUser({ password });
  if (error) return toast(esc(error.message), "err");
  document.getElementById("pw").value = "";
  toast("Password changed.");
}
async function deleteMe() {
  if (!confirm("Delete your account and number for good?")) return;
  const { error } = await db.rpc("delete_me");
  if (error) return toast(esc(error.message), "err");
  await db.auth.signOut({ scope: "local" });
  await loadUser(null);
  go("home");
  toast("Account deleted.");
}
function toggleMenu() { state.menu = !state.menu; render(); }

const menulessRender = render;
render = function () {
  menulessRender();
  const app = document.getElementById("app");
  const header = app.querySelector("header");
  if (!header) return;
  app.querySelector('form[onsubmit^="handleSaveProfile"]')?.remove();
  if (PAGES[state.route]) header.insertAdjacentHTML("afterend", PAGES[state.route]());
  header.firstElementChild.lastElementChild.insertAdjacentHTML("beforeend", `<button onclick="toggleMenu()" aria-label="Menu" class="${btn} text-lg">☰</button>`);
  if (state.route === "register") app.querySelector('form[onsubmit^="handleRegister"]')?.insertAdjacentHTML("beforeend", `<p class="text-xs">By signing up you agree to the Terms and Privacy Policy in the ☰ menu.</p>`);
  if (!state.menu) return;
  const user = state.currentUser;
  const items = [user.id && ["My account", "go('account')"], user.role === "admin" && ["👑 Admin", "go('admin')"], ["How it works", "go('how')"], ["🚀 Share with friends", "shareSite()"], ["💼 For business owners", "location.href='mailto:vaystaviews@gmail.com?subject=Advertise'"], ["Contact support", "location.href='mailto:vaystaviews@gmail.com'"], ["Privacy Policy", "go('privacy')"], ["Terms and rules", "go('terms')"], user.id ? ["Log out", "logout()"] : ["Log in", "go('login')"]].filter(Boolean);
  app.insertAdjacentHTML("beforeend", `<div class="fixed inset-0 z-50 bg-black/60" onclick="if(event.target===this)toggleMenu()">
    <div class="ml-auto h-full w-72 max-w-[85%] overflow-y-auto bg-[var(--card)] p-4 pt-12 space-y-2">
    <button onclick="toggleMenu()" class="${btn}">✕ Close</button>
    ${items.map(([label, run]) => `<button onclick="state.menu=false;render();${run.replace(/"/g, "&quot;")}" class="block w-full text-left ${btn} py-3 text-sm">${label}</button>`).join("")}</div></div>`);
};
const menulessGo = go;
go = (route) => { state.menu = false; menulessGo(route); };
render();

// ---- Premium ----
const STATES = "Abia,Adamawa,Akwa Ibom,Anambra,Bauchi,Bayelsa,Benue,Borno,Cross River,Delta,Ebonyi,Edo,Ekiti,Enugu,FCT Abuja,Gombe,Imo,Jigawa,Kaduna,Kano,Katsina,Kebbi,Kogi,Kwara,Lagos,Nasarawa,Niger,Ogun,Ondo,Osun,Oyo,Plateau,Rivers,Sokoto,Taraba,Yobe,Zamfara".split(",");
const CATS = ["Fashion", "Food", "Phones & Tech", "Beauty", "Services", "Other", "Not a business"];
let vip = null, pays = { pending: [], states: {} };
PROTECTED.push("premium");
const opts = (list, chosen) => list.map((v) => `<option ${v === chosen ? "selected" : ""}>${v}</option>`).join("");
const big = "w-full rounded-xl sh-green px-4 py-3 text-sm font-bold cursor-pointer";
const support = `<a href="mailto:vaystaviews@gmail.com?subject=Premium%20help" class="${btn} inline-block">💬 Contact support</a>`;

async function loadVip() {
  const session = (await db.auth.getSession()).data.session;
  let next = null;
  if (session) { const { data, error } = await db.rpc("my_premium"); if (error) return; next = data; }
  if (JSON.stringify(next) !== JSON.stringify(vip)) { vip = next; render(); }
}
async function loadPays() {
  const { data, error } = await db.rpc("admin_payments");
  if (!error) { pays = data; render(); }
}
async function saveProfileExtra(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  const { error } = await db.rpc("set_profile", { p_state: f.get("state"), p_category: f.get("category"), p_auto: f.get("auto") === "on" });
  if (error) return toast(esc(error.message), "err");
  toast("Saved.");
  loadVip();
}
const shrink = async (file) => {
  const img = await createImageBitmap(file), k = Math.min(1, 1100 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.7);
};
async function sendReceipt(e) {
  e.preventDefault();
  const f = new FormData(e.target), button = e.target.querySelector("button");
  button.disabled = true;
  try {
    const { error } = await db.rpc("submit_payment", { p_sender: f.get("sender"), p_receipt: await shrink(f.get("receipt")) });
    if (error) throw error;
    toast("Receipt sent.");
    await loadVip();
  } catch (err) { toast(esc(err.message || "Could not send that picture."), "err"); button.disabled = false; }
}
async function review(id, ok) {
  let reason = "";
  if (ok && !confirm("Have you seen the money in your PalmPay app?")) return;
  if (!ok) { reason = prompt("Why are you rejecting it?"); if (!reason) return; }
  const { error } = await db.rpc("review_payment", { p_id: id, p_approve: ok, p_reason: reason });
  if (error) return toast(esc(error.message), "err");
  loadPays();
}

renderPremium = () => {
  if (!vip) return para("Premium", ["Loading…"]);
  const status = vip.pay?.status;
  const perks = [
    "⚡ <b>Join automatically.</b> We add your number every day, so you don't have to.",
    "📥 <b>Missed a download?</b> Get your contacts again for up to 7 days.",
    "🗺️ <b>Choose your audience.</b> Get contacts from the states or business type you want.",
    "🌅 <b>Be first.</b> Download 15 minutes before free members.",
    "⭐ <b>Stand out.</b> A star shows beside your name.",
    "🚫 <b>No adverts.</b> Nothing to disturb you."];
  const pay = status === "pending"
    ? `<div class="${box} text-center animate-pulse"><div class="text-3xl">⏳</div><h2 class="font-extrabold">Payment not yet confirmed</h2><p class="text-sm">We're checking it. This can take up to 24 hours.</p></div><div class="text-center">${support}</div>`
    : `<div class="${box}">${status === "rejected" ? `<p class="text-sm text-red-500">Your last receipt was rejected: ${esc(vip.pay.reason)}</p>${support}` : ""}
        <p class="text-sm">Transfer <b>₦5,000</b> (30 days) to:</p><p class="text-2xl font-extrabold">916 324 4306</p><p class="text-sm">PalmPay · Segun Inioluwa Olabamiji</p>
        <form onsubmit="sendReceipt(event)" class="space-y-2"><input name="sender" required placeholder="Name on the account you paid from" class="${inp}"/>
        <label class="block text-xs">Receipt screenshot<input name="receipt" type="file" accept="image/*" required class="${inp}"/></label><button class="${big}">I have paid, send receipt</button></form></div>`;
  return `<div class="space-y-3">${para("⭐ Premium · ₦5,000 a month", perks)}
    ${vip.active ? `<div class="${box}"><h2 class="font-extrabold">✅ Premium active until ${esc(vip.until)}</h2></div>` : ""}${pay}</div>`;
};
renderDownload = () => {
  const on = vip?.active;
  return `<form onsubmit="handleDownload(event)" class="${box}"><h1 class="text-lg font-extrabold">Download contacts</h1>
    ${on ? `<label class="block text-xs">List<select name="date" class="${inp}"><option value="">Today</option>${opts(vip.dates)}</select></label>
      <details class="text-sm"><summary>States (none ticked = All)</summary><div class="grid grid-cols-2 gap-1 pt-2">${STATES.map((s) => `<label><input type="checkbox" name="states" value="${s}"/> ${s}</label>`).join("")}</div></details>
      <label class="block text-xs">Business category<select name="category" class="${inp}"><option value="">All</option>${opts(CATS)}</select></label>`
    : `<input name="pass" required value="${esc(mine.code || "")}" placeholder="Your password" class="${inp}"/>`}
    <button class="${big}">Download VCF</button></form>`;
};
handleDownload = async (e) => {
  e.preventDefault();
  const f = new FormData(e.target), states = f.getAll("states");
  const { data, error } = await db.rpc("get_list", { p_code: f.get("pass") || "", p_date: f.get("date") || null, p_states: states.length ? states : null, p_category: f.get("category") || null });
  if (error) return toast(esc(error.message), "err");
  if (!data.length) return toast("No contacts match.");
  const clean = (v) => String(v).replace(/[\r\n;,\\]/g, " ");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data.map((c) => `BEGIN:VCARD\r\nVERSION:3.0\r\nN:;${clean(c.name)};;;\r\nFN:${clean(c.name)}\r\nTEL;TYPE=CELL:${clean(c.phone)}\r\nEND:VCARD`).join("\r\n")], { type: "text/vcard" }));
  a.download = "vaystaviews-contacts.vcf";
  a.click();
};
const basePrivacy = PAGES.privacy;
PAGES.privacy = () => basePrivacy() + para("State, business and payments", ["Your state and business category are used so Premium members can filter lists you join.", "Payment receipts and the sender's name are seen by the owner to confirm payment."]);

const vipRender = render;
render = function () {
  vipRender();
  const app = document.getElementById("app"), header = app.querySelector("header");
  if (!header || !vip || !state.currentUser.id) return;
  if (vip.active) app.querySelectorAll("p").forEach((p) => { if (p.textContent === "Sponsored") p.parentElement.remove(); });
  if (vip.active && state.route === "dashboard") app.querySelector("h1")?.append(" ⭐");
  if (state.route === "account" || (!vip.state && state.route === "dashboard")) header.insertAdjacentHTML("afterend", `<form onsubmit="saveProfileExtra(event)" class="${box} mb-3"><h2 class="font-extrabold">Your state and business</h2>
    <select name="state" required class="${inp}"><option value="">Pick your state</option>${opts(STATES, vip.state)}</select>
    <select name="category" class="${inp}">${opts(CATS, vip.category || "Not a business")}</select>
    ${vip.active ? `<label class="block text-sm"><input type="checkbox" name="auto" ${vip.auto ? "checked" : ""}/> Auto-join every day. I agree my name and number are shared with each day's list.</label>` : ""}
    <button class="${btn}">Save</button></form>`);
  if (state.route === "admin" && state.currentUser.role === "admin") header.insertAdjacentHTML("afterend", `<div class="space-y-3 mb-3"><div class="${box}"><h2 class="font-extrabold">Payments waiting: ${pays.pending.length}</h2></div>
    ${pays.pending.map((p) => `<div class="${box}"><p class="text-sm"><b>${esc(p.name)}</b> · ${esc(p.phone || "")}<br>Paid from: ${esc(p.sender)}</p><img src="${esc(p.receipt)}" alt="Receipt" class="w-full rounded-xl"/><button onclick="review(${p.id},true)" class="${btn}">✅ Approve</button> <button onclick="review(${p.id},false)" class="${btn}">❌ Reject</button></div>`).join("")}
    <div class="${box}"><h2 class="font-extrabold">Members by state</h2><p class="text-sm">${Object.entries(pays.states).map(([s, n]) => `${esc(s)}: ${n}`).join("<br>")}</p></div></div>`);
};
const vipGo = go;
go = (route) => { vipGo(route); if (db) { loadVip(); if (state.route === "admin") loadPays(); } };
if (db) db.auth.onAuthStateChange(() => setTimeout(loadVip, 0));

// ---- Dashboard, old files and Spotlight ----
let hub = null, spots = [];
const ref = new URLSearchParams(location.search).get("ref");
try { if (ref) localStorage.setItem("vv-ref", ref); } catch {}
async function loadHub() {
  const s = await db.rpc("spotlight");
  const session = (await db.auth.getSession()).data.session;
  let next = null;
  if (session) {
    let code = ref;
    try { code = localStorage.getItem("vv-ref") || ref; } catch {}
    if (code) await db.rpc("claim_ref", { p_ref: code });
    const h = await db.rpc("my_home");
    if (h.error) return;
    next = h.data;
  }
  if (JSON.stringify([next, s.data]) !== JSON.stringify([hub, spots])) { hub = next; spots = s.data || []; render(); }
}
shareSite = async () => {
  const text = SHARE + (hub ? "?ref=" + hub.ref : "");
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast("Copied. Paste it anywhere."); }
  } catch (e) { if (e.name !== "AbortError") toast("Could not share.", "err"); }
};
async function claimSpot() {
  if (!confirm("Show your name and WhatsApp number publicly on the home page for 7 days?")) return;
  const { error } = await db.rpc("claim_spot");
  if (error) return toast(esc(error.message), "err");
  toast("You are in the Spotlight!");
  loadHub();
}
const fileRows = () => hub.files.map((f) => {
  const today = f.day === hub.today, on = vip?.active;
  let action = `<span class="text-xs">❌ You didn't drop your number</span>`;
  if (f.joined) action = on || (today && f.used < 2)
    ? `<button type="button" onclick="dl('${f.day}')" class="rounded-lg sh-green px-3 py-2 text-xs font-bold cursor-pointer">Download${on ? "" : ` (${2 - f.used} left)`}</button>`
    : `<button type="button" onclick="go('premium')" class="${btn}">🔒 ${today ? "Go Premium for more" : "Go Premium to access old downloads"}</button>`;
  return `<div class="flex items-center justify-between gap-2 border-t border-[var(--border)] py-2"><div class="text-sm font-bold">${today ? "Today" : f.day}<div class="text-xs font-normal">${f.n} contacts</div></div><div class="text-right">${action}</div></div>`;
}).join("");
renderDownload = () => !hub ? para("Downloads", ["Loading…"]) : `<div class="space-y-3">
  ${vip?.active ? `<form id="filters" class="${box}"><details class="text-sm"><summary>Choose states (none = All)</summary><div class="grid grid-cols-2 gap-1 pt-2">${STATES.map((s) => `<label><input type="checkbox" name="states" value="${s}"/> ${s}</label>`).join("")}</div></details>
    <select name="category" class="${inp}"><option value="">All businesses</option>${opts(CATS)}</select></form>` : ""}
  <div class="${box}"><h1 class="text-lg font-extrabold">📂 Your files</h1>${fileRows()}</div></div>`;
async function dl(day) {
  const form = document.getElementById("filters"), f = form ? new FormData(form) : null;
  const states = f ? f.getAll("states") : [];
  const { data, error } = await db.rpc("get_list", { p_code: "", p_date: day, p_states: states.length ? states : null, p_category: f?.get("category") || null });
  if (error) return toast(esc(error.message), "err");
  if (!data.length) return toast("No contacts in this list.");
  const clean = (v) => String(v).replace(/[\r\n;,\\]/g, " ");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data.map((c) => `BEGIN:VCARD\r\nVERSION:3.0\r\nN:;${clean(c.name)};;;\r\nFN:${clean(c.name)}\r\nTEL;TYPE=CELL:${clean(c.phone)}\r\nEND:VCARD`).join("\r\n")], { type: "text/vcard" }));
  a.download = "vaystaviews-" + day + ".vcf";
  a.click();
  if (!vip?.active) setTimeout(loadHub, 500);
}
const hubRender = render;
render = function () {
  hubRender();
  const app = document.getElementById("app"), header = app.querySelector("header");
  if (!header) return;
  app.querySelectorAll("p").forEach((p) => {
    if (p.innerHTML.includes("Missed a download?")) p.innerHTML = "📂 <b>Old lists.</b> Download every list you joined, any time.";
  });
  if (state.route === "premium") app.querySelector('form[onsubmit^="sendReceipt"]')?.insertAdjacentHTML("afterbegin", `<p class="text-xs">After approval we add your number to the list every day automatically. You can switch this off in My account.</p>`);
  if (state.route === "home" && spots.length) header.insertAdjacentHTML("afterend", `<div class="${box} mb-4"><h2 class="font-extrabold">🌟 Spotlight</h2>${spots.map((s) => `<div class="flex justify-between gap-2"><span class="text-sm">${esc(s.name)}</span><a href="https://wa.me/${esc(s.phone.replace(/\D/g, ""))}" target="_blank" rel="noopener" class="${btn}">WhatsApp</a></div>`).join("")}</div>`);
  if (state.route !== "dashboard" || !hub) return;
  const joined = hub.files.some((f) => f.day === hub.today && f.joined);
  header.insertAdjacentHTML("afterend", `<div class="space-y-3 mb-3">
    <div class="${box}"><p class="text-sm font-bold">${joined ? "✅ Your number is in today's list" : "⚠️ You have not dropped your number today"}</p><p class="text-xs">🟢 ${mine.count} people have joined · opens at ${fmt12(state.schedule.release)}</p></div>
    ${vip?.active ? `<div class="${box}"><p class="text-sm font-bold">⭐ ${hub.left} days left · ends ${esc(hub.until)}</p><div class="h-3 rounded-full bg-[var(--border)]"><div class="h-3 rounded-full sh-green" style="width:${Math.min(100, (hub.left / 30) * 100)}%"></div></div></div>` : ""}
    <div class="grid grid-cols-2 gap-3"><div class="${box}"><p class="text-xs">Days joined</p><p class="text-2xl font-extrabold">${hub.days}</p></div><div class="${box}"><p class="text-xs">Contacts in your files</p><p class="text-2xl font-extrabold">${hub.contacts}</p></div></div>
    <div class="${box}"><h2 class="font-extrabold">🌟 Get in the Spotlight free</h2><p class="text-sm">Invite 10 friends who join a list. Your name and WhatsApp button go on the home page for a week.</p>
      <p class="text-sm font-bold">${Math.min(hub.invited, 10)} of 10 invited${hub.spot ? " · live until " + esc(hub.spot) : ""}</p>
      <button onclick="shareSite()" class="${btn}">Share my invite link</button>${hub.invited >= 10 ? ` <button onclick="claimSpot()" class="${btn}">Claim my week</button>` : ""}</div></div>`);
};
const hubGo = go;
go = (route) => { hubGo(route); if (db) loadHub(); };
if (db) db.auth.onAuthStateChange(() => setTimeout(loadHub, 0));

// ---- Design polish and Add to Home Screen ----
const HOME_URL = "https://vaystaview.github.io/vaystaviews/", ICON = HOME_URL + "vaystaviews-pfp.png";
const manifest = { name: "VaystaViews", short_name: "VaystaViews", start_url: HOME_URL, scope: HOME_URL, display: "standalone",
  background_color: "#0a0c0b", theme_color: "#0a0c0b", icons: [{ src: ICON, sizes: "1080x1080", type: "image/png" }] };
document.head.insertAdjacentHTML("beforeend", `<link rel="apple-touch-icon" href="${ICON}">
<link rel="manifest" href="data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="VaystaViews">
<style>
body{padding-top:env(safe-area-inset-top);background-image:radial-gradient(60rem 30rem at 50% -8rem,rgba(34,197,94,.16),transparent);background-repeat:no-repeat}
#app .rounded-3xl,#app .rounded-2xl{box-shadow:0 10px 30px -18px rgba(0,0,0,.35)}
#app button,#app a{transition:transform .12s ease,filter .12s ease}
#app button:active,#app a:active{transform:scale(.96)}
#app .sh-green{background-image:linear-gradient(135deg,#22c55e,#15803d);box-shadow:0 8px 20px -10px rgba(22,163,74,.8)}
#app .sh-dark-card{background-image:linear-gradient(150deg,#12251a,#0a0c0b 60%)}
#app section h1{background:linear-gradient(100deg,var(--foreground) 45%,#16a34a);-webkit-background-clip:text;background-clip:text;color:transparent}
#app input:focus,#app select:focus{outline:3px solid rgba(34,197,94,.45);outline-offset:1px}
</style>`);

let installPrompt = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installPrompt = e; render(); });
async function installApp() {
  if (installPrompt) { installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; return render(); }
  toast(/iphone|ipad/i.test(navigator.userAgent) ? "Tap Share, then Add to Home Screen." : "Open your browser menu, then tap Add to Home screen.");
}
const polishRender = render;
render = function () {
  polishRender();
  const app = document.getElementById("app");
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (installed || (state.route !== "home" && state.route !== "dashboard")) return;
  app.insertAdjacentHTML("beforeend", `<div class="${box} mt-3 flex items-center gap-3"><img src="${ICON}" alt="" class="h-12 w-12 rounded-xl"/>
    <div class="flex-1"><p class="text-sm font-extrabold">Get VaystaViews on your phone</p><p class="text-xs">Open it like an app.</p></div>
    <button onclick="installApp()" class="rounded-xl sh-green px-4 py-2 text-xs font-bold cursor-pointer">Add</button></div>`);
};
render();
