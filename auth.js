// Real authentication with Supabase
let db = null;
const GUEST = { id: null, displayName: "Guest", email: "", role: "guest", isPremium: false, autoParticipate: false, batchesJoined: 0 };
const PROTECTED = ["dashboard", "submit", "download", "admin"];

function authFail(message) { state.authError = message; render(); }

async function loadUser(session) {
  if (!session) {
    state.currentUser = { ...GUEST };
    state.todaySubmission = null;
    return;
  }
  const { data, error } = await db.from("profiles").select("display_name, role").eq("id", session.user.id).single();
  if (error) toast("Could not load your profile. Please refresh.", "err");
  if (state.currentUser.id !== session.user.id) state.todaySubmission = null;
  state.currentUser = {
    ...GUEST,
    id: session.user.id,
    email: session.user.email,
    displayName: data?.display_name || "Member",
    role: data?.role || "member",
  };
}

async function handleRegister(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const name = String(fd.get("name")).trim();
  const email = String(fd.get("email")).trim();
  const password = String(fd.get("password"));
  if (!name) return authFail("Enter a display name.");
  if (password.length < 8) return authFail("Password must be at least 8 characters.");
  if (password !== String(fd.get("confirm"))) return authFail("Passwords do not match.");
  const button = e.target.querySelector("[type=submit]");
  button.disabled = true;
  const { data, error } = await db.auth.signUp({ email, password, options: { data: { display_name: name } } });
  button.disabled = false;
  if (error) return authFail(error.message);
  if (!data.session) { toast("Check your email to confirm your account."); return go("login"); }
  await loadUser(data.session);
  toast("Account created.");
  go("dashboard");
}

async function handleLogin(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const button = e.target.querySelector("[type=submit]");
  button.disabled = true;
  const { data, error } = await db.auth.signInWithPassword({
    email: String(fd.get("email")).trim(),
    password: String(fd.get("password")),
  });
  button.disabled = false;
  if (error) return authFail(error.message);
  await loadUser(data.session);
  toast("Signed in.");
  go("dashboard");
}

async function logout() {
  const { error } = await db.auth.signOut();
  if (error) return toast("Could not log out. Try again.", "err");
  await loadUser(null);
  go("home");
}

async function sendReset() {
  const email = document.getElementById("reset-mail").value.trim();
  if (!email) return toast("Enter your email.", "err");
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error) return toast("Could not send the email. Try again later.", "err");
  state.forgotModal = false;
  toast("If that account exists, a reset link is on its way.");
  render();
}

async function saveNewPassword() {
  const password = document.getElementById("new-password").value;
  if (password.length < 8) return toast("Use at least 8 characters.", "err");
  const { error } = await db.auth.updateUser({ password });
  if (error) return toast("Could not update your password.", "err");
  state.recovery = false;
  toast("Password updated.");
  render();
}

async function handleSaveProfile(e) {
  e.preventDefault();
  const name = String(new FormData(e.target).get("displayName")).trim();
  if (!name || name.length > 60) return toast("Name must be 1 to 60 characters.", "err");
  const { error } = await db.from("profiles").update({ display_name: name }).eq("id", state.currentUser.id);
  if (error) return toast("Could not save. Try again.", "err");
  state.currentUser.displayName = name;
  toast("Account settings saved.");
  render();
}

async function startApp() {
  const ready = window.supabase && SUPABASE_URL.startsWith("https://") && !SUPABASE_KEY.startsWith("PASTE");
  state.currentUser = { ...GUEST };
  if (!ready) {
    render();
    return toast("Supabase is not set up. Check config.js.", "err");
  }
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  db.auth.onAuthStateChange((event, session) => {
    // setTimeout avoids calling Supabase from inside its own callback
    setTimeout(async () => {
      if (event === "PASSWORD_RECOVERY") { state.recovery = true; render(); }
      if (event === "SIGNED_OUT") { await loadUser(null); go("home"); }
    }, 0);
  });
  const { data } = await db.auth.getSession();
  await loadUser(data.session);
  render();
}

// ---- Connect the existing design to real accounts ----
// Theme colours your page expects (the preview tool used to supply these)
document.head.insertAdjacentHTML("beforeend", `<style>
:root{color-scheme:light dark;--background:#f7f9f8;--foreground:#0f1412;--card:#fff;--border:#e2e8e4;--muted-foreground:#5f6b65}
@media (prefers-color-scheme:dark){:root{--background:#0f1211;--foreground:#f2f5f3;--card:#171b19;--border:#2a312d;--muted-foreground:#9aa6a0}}
</style>`);

const baseGo = go;
go = function (route) {
  if (PROTECTED.includes(route) && !state.currentUser.id) { route = "login"; toast("Please log in first."); }
  if (route === "admin" && state.currentUser.role !== "admin") route = "dashboard";
  baseGo(route);
};

const baseRender = render;
render = function () {
  baseRender();
  const app = document.getElementById("app");
  const find = (sel) => app.querySelector(sel);
  if (state.currentUser.id) {
    const signUp = find(`header button[onclick="go('register')"]`);
    find(`header button[onclick="go('login')"]`)?.remove();
    if (signUp) { signUp.textContent = "Log out"; signUp.setAttribute("onclick", "logout()"); }
  }
  if (state.currentUser.role !== "admin") find(`button[onclick="go('admin')"]`)?.remove();
  find(`button[onclick^="quickDemo"]`)?.parentElement.remove();
  find(`form[onsubmit^="handleSaveProfile"] [name=email]`)?.setAttribute("readonly", "");
  find(`input[name=password][placeholder^="Minimum"]`)?.setAttribute("placeholder", "Minimum 8 characters");
  find(`button[onclick^="state.upgradeModal=true"]`)?.setAttribute("onclick", "toast('Premium payments are coming in a later step.')");
  find(`button[onclick*="Mock reset link"]`)?.setAttribute("onclick", "sendReset()");
  if (state.recovery) app.insertAdjacentHTML("beforeend", `
    <div class="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div class="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4">
        <h2 class="text-lg font-extrabold">Choose a new password</h2>
        <input id="new-password" type="password" autocomplete="new-password" placeholder="Minimum 8 characters" class="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm"/>
        <button onclick="saveNewPassword()" class="w-full rounded-xl sh-green py-3 text-sm font-bold cursor-pointer">Save password</button>
      </div>
    </div>`);
};

startApp();
