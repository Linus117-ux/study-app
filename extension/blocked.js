const params = new URLSearchParams(location.search);
const target = params.get("url") || "";
const mode = params.get("mode") || "block";
const $ = (id) => document.getElementById(id);
let host = "";
try { host = new URL(target).hostname.replace(/^www\./, ""); } catch {}
$("site").textContent = host ? `${host} is blocked right now.` : "";

chrome.storage.local.get(["state"]).then(async ({ state }) => {
  const { appUrl = "" } = await chrome.storage.sync.get("appUrl");
  if (state) {
    $("title").textContent = { focus: "Focus session", bedtime: "Bedtime lock", default: "Study first" }[state.mode] || "Blocked";
    $("message").textContent = state.message;
    if (state.balance_minutes > 0 && state.mode === "default") $("earned").textContent = `You have ${state.balance_minutes} earned minutes — spend them in the app (Focus control).`;
    if (state.until) {
      const tick = () => {
        const ms = Date.parse(state.until) - Date.now();
        if (ms <= 0) { $("countdown").textContent = "0:00"; location.replace(target); return; }
        $("countdown").textContent = `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
      };
      tick();
      setInterval(tick, 1000);
    }
  }
  const actions = $("actions");
  if (appUrl) {
    const a = document.createElement("a");
    a.className = "btn"; a.href = `${appUrl}/`; a.textContent = "Open Study app";
    actions.appendChild(a);
  }
  if (mode === "warn") {
    const b = document.createElement("button");
    b.className = "secondary"; b.textContent = "Continue anyway (5 min)";
    b.onclick = async () => { await chrome.runtime.sendMessage({ type: "allowFor5", url: target }); location.replace(target); };
    actions.appendChild(b);
  }
});
