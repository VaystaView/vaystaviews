// VaystaViews part 1: real submissions and downloads
BRAND.name = "VaystaViews";
document.title = "VaystaViews";
FAQS.splice(2, 2, { q: "What happens if I miss the 6 PM deadline?", a: "You can join again when the next window opens at 6 AM Nigeria time." },
  { q: "Who can see my number?", a: "Only members who join the same day's list, after you give consent." });
let mine = { code: null, phone: "", count: 0, total: 0 };
const card = "rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3";
const field = "w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm";
const green = "rounded-xl sh-green px-4 py-3 text-sm font-bold cursor-pointer";

async function refresh(session) {
  let next = { code: null, phone: "", count: 0, total: 0 };
  if (session === undefined) session = (await db.auth.getSession()).data.session;
  if (session) {
    const { data, error } = await db.rpc("my_today");
    if (error) return toast("Could not load today's list.", "err");
    next = data;
  }
  if (JSON.stringify(next) !== JSON.stringify(mine)) { mine = next; render(); }
}

const codeBox = () => `<div class="rounded-2xl sh-dark-card p-4 text-center"><div class="text-xs">Your password for this list</div><div class="mt-1 font-mono text-2xl font-extrabold text-emerald-400">${esc(mine.code)}</div></div>`;

renderDashboard = (snap) => `<div class="sh-fade space-y-4">
  <div class="${card}"><h1 class="text-xl font-extrabold">Welcome, ${esc(state.currentUser.displayName.split(" ")[0])}</h1>
    <p class="text-xs">${mine.code ? "You have joined this list." : "You have not joined yet."} Days joined: ${mine.total}</p>
    ${mine.code ? codeBox() : ""}
    <button onclick="go('submit')" class="${green}">Submit WhatsApp number</button>
    <button onclick="go('download')" class="${green}">Download contacts</button></div>
  <div class="${card}"><p class="text-xs">${snap.target}</p>${countdownHtml(snap)}</div>
  <form onsubmit="handleSaveProfile(event)" class="${card}"><div class="text-sm font-bold">Account settings</div>
    <input name="displayName" value="${esc(state.currentUser.displayName)}" class="${field}"/>
    <input name="email" readonly value="${esc(state.currentUser.email)}" class="${field}"/>
    <button type="submit" class="${green}">Save changes</button></form></div>`;

renderSubmit = (snap) => `<div class="sh-fade max-w-md mx-auto space-y-4">
  <form onsubmit="handleSubmitNumber(event)" class="${card}">
    <h1 class="text-lg font-extrabold">Submit number</h1>
    <p class="text-xs">${snap.isOpen ? "Open now, closes at 6 PM Nigeria time." : "Closed. Open daily 6 AM to 6 PM Nigeria time."}</p>
    <input name="phone" type="tel" required value="${esc(mine.phone || "")}" placeholder="Your WhatsApp number" class="${field}"/>
    <label class="flex gap-2 text-xs"><input name="consent" type="checkbox" required/><span>I agree that other members who join today will receive my name and number.</span></label>
    <button type="submit" ${snap.isOpen ? "" : "disabled"} class="w-full ${green} disabled:opacity-50">Submit number</button>
  </form>${mine.code ? codeBox() : ""}</div>`;

renderDownload = (snap) => `<div class="sh-fade max-w-md mx-auto">
  <form onsubmit="handleDownload(event)" class="${card}">
    <h1 class="text-lg font-extrabold">Today's list</h1>
    <p class="text-xs">${mine.count} members joined. ${snap.isRel || snap.phase === "before_open" ? "The list is ready." : "It opens at 9 PM Nigeria time."}</p>
    <input name="pass" required value="${esc(mine.code || "")}" placeholder="Your password" class="${field}"/>
    <button type="submit" class="w-full ${green}">Download contacts</button>
  </form></div>`;

const soon = (title, text) => `<div class="${card}"><h1 class="text-lg font-extrabold">${title}</h1><p class="text-xs">${text}</p></div>`;
renderPremium = () => soon("Premium", "Premium is coming soon.");
renderAdmin = () => soon("Admin", "Real admin tools are coming next.");
adCard = () => "";

handleSubmitNumber = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const { error } = await db.rpc("join_batch", { p_phone: String(fd.get("phone")), p_consent: fd.get("consent") === "on" });
  if (error) return toast(error.message.includes("on your account") ? "Use the number you signed up with." : esc(error.message), "err");
  toast("You are on today's list.");
  await refresh();
};

handleDownload = async (e) => {
  e.preventDefault();
  const { data, error } = await db.rpc("get_batch", { p_code: String(new FormData(e.target).get("pass")) });
  if (error) return toast(esc(error.message), "err");
  if (!data.length) return toast("No other members joined today.");
  const clean = (v) => String(v).replace(/[\r\n;,\\]/g, " ");
  const vcf = data.map((c) => `BEGIN:VCARD\r\nVERSION:3.0\r\nN:;${clean(c.name)};;;\r\nFN:${clean(c.name)}\r\nTEL;TYPE=CELL:${clean(c.phone)}\r\nEND:VCARD`).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([vcf], { type: "text/vcard" }));
  a.download = "vaystaviews-contacts.vcf";
  a.click();
};

// Remove demo labels, test buttons and the Premium advert
const oldRender = render;
render = function () {
  oldRender();
  const app = document.getElementById("app");
  app.querySelectorAll('button[onclick^="setClock"]').forEach((b) => b.remove());
  app.querySelectorAll("span, p").forEach((el) => {
    const t = el.textContent.trim();
    if (t === "DEMO" || t === "Clock:") el.remove();
    else if (t.includes("Demo Preview Mode")) el.textContent = "© 2026 VaystaViews";
    else if (t.includes("demo account")) el.textContent = "Sign in to your VaystaViews account.";
  });
  app.querySelector('button[onclick="go(\'premium\')"].bg-emerald-500')?.closest("section")?.remove();
  // Logged-in members see a different home button and greeting
  if (state.route === "home" && state.currentUser.id) {
    const start = app.querySelector('section button[onclick="go(\'register\')"]');
    if (start) {
      start.textContent = "Submit my number →";
      start.setAttribute("onclick", "go('submit')");
      const eyebrow = app.querySelector("section p");
      if (eyebrow) eyebrow.textContent = "Welcome back, " + state.currentUser.displayName.split(" ")[0];
    }
  }
};

const loaderGo = go;
go = (route) => { loaderGo(route); if (db) refresh(); };
if (db) db.auth.onAuthStateChange((event, session) => setTimeout(() => refresh(session), 0));
render();

// VaystaViews logo (Eye V)
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="215 30 110 110" width="100%" height="100%"><rect x="215" y="30" width="110" height="110" rx="26" fill="#0a0c0b"/><path d="M235 66Q270 30 305 66Q270 102 235 66Z" fill="none" stroke="#22c55e" stroke-width="6" stroke-linejoin="round"/><circle cx="270" cy="66" r="9" fill="#fff"/><path d="M248 101L270 122L292 101" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
logoMarkup = () => `<button onclick="go('home')" class="inline-flex items-center gap-2.5 cursor-pointer"><span class="h-8 w-8 shrink-0">${LOGO}</span><span class="text-base font-bold tracking-tight">${BRAND.name}</span></button>`;
document.head.insertAdjacentHTML("beforeend", `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(LOGO)}">`);
render();

// One account, one WhatsApp number
FAQS[0] = { q: "Why do you ask for my WhatsApp number?", a: "Each account is tied to one number. It is only shared with members of a day's list after you agree to join that day." };

handleRegister = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const get = (k) => String(fd.get(k) || "");
  const name = get("name").trim(), email = get("email").trim(), password = get("password");
  let phone = get("phone").replace(/[\s()-]/g, "");
  if (/^0\d{10}$/.test(phone)) phone = "+234" + phone.slice(1);
  if (!name) return toast("Enter a display name.", "err");
  if (!/^\+[1-9]\d{9,14}$/.test(phone)) return toast("Enter a valid WhatsApp number.", "err");
  if (password.length < 8) return toast("Password must be at least 8 characters.", "err");
  if (password !== get("confirm")) return toast("Passwords do not match.", "err");
  const button = e.target.querySelector("[type=submit]");
  button.disabled = true;
  const { data, error } = await db.auth.signUp({ email, password, options: { data: { display_name: name, phone } } });
  button.disabled = false;
  if (error) return toast(error.message.includes("Database error") ? "That number may already have an account." : esc(error.message), "err");
  if (!data.session) { toast("Check your email to confirm your account."); return go("login"); }
  await loadUser(data.session);
  toast("Account created.");
  go("dashboard");
};

const numberlessRender = render;
render = function () {
  numberlessRender();
  const app = document.getElementById("app");
  const email = app.querySelector('form[onsubmit^="handleRegister"] [name=email]');
  if (email) email.parentElement.insertAdjacentHTML("afterend", `<div><label class="block text-xs font-semibold mb-1">WhatsApp number</label><input name="phone" type="tel" required placeholder="e.g. 08012345678" class="${field}"/><p class="mt-1 text-xs">Use your real WhatsApp number. One account per number, and you can only submit this one.</p></div>`);
  if (state.route === "register") {
    const note = app.querySelector("div.sh-green-soft");
    if (note) note.textContent = "Your number is only shared when you agree to join a day's list.";
  }
  app.querySelectorAll("p").forEach((p) => { if (p.textContent.includes("Never asked")) p.textContent = "Add your name, email and WhatsApp number. One account per number."; });
  const input = app.querySelector('form[onsubmit^="handleSubmitNumber"] [name=phone]');
  if (input) input.placeholder = "The number you signed up with";
};
render();
