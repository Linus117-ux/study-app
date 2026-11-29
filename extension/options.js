const $ = (id) => document.getElementById(id);
chrome.storage.sync.get(["appUrl", "token"]).then(({ appUrl = "", token = "" }) => { $("appUrl").value = appUrl; $("token").value = token; });
$("save").onclick = async () => {
  const appUrl = $("appUrl").value.trim().replace(/\/+$/, "");
  const token = $("token").value.trim();
  await chrome.storage.sync.set({ appUrl, token });
  $("result").textContent = "Testing…";
  const { state, error } = await chrome.runtime.sendMessage({ type: "refresh" });
  $("result").textContent = error ? `Couldn't connect: ${error}` : `Connected ✓ — ${state.message}`;
};
