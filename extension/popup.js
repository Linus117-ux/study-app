const $ = (id) => document.getElementById(id);
function render({ state, error, checkedAt }) {
  if (error && !state) { $("status").textContent = error; return; }
  if (!state) { $("status").textContent = "Not connected."; return; }
  const label = { focus: "Focus session", bedtime: "Bedtime lock", channel_window: "Channel window", free_time: "Free time", default: "Study mode" }[state.mode];
  $("status").textContent = `${label}: ${state.block ? (state.enforce === "warn" ? "warning on distracting sites" : "distracting sites blocked") : "sites allowed"}`;
  $("detail").textContent = `${state.message} Studied ${state.study_minutes_today} min today · ${state.balance_minutes} free min left.` + (error ? ` (Last check failed: ${error})` : "") + (checkedAt ? ` Checked ${new Date(checkedAt).toLocaleTimeString()}.` : "");
}
chrome.storage.local.get(["state", "error", "checkedAt"]).then(render);
$("refresh").onclick = async () => render(await chrome.runtime.sendMessage({ type: "refresh" }));
$("open").onclick = async () => {
  const { appUrl } = await chrome.storage.sync.get("appUrl");
  chrome.tabs.create({ url: appUrl ? `${appUrl}/focus` : chrome.runtime.getURL("options.html") });
};
