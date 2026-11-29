// Study Focus Guard: polls the Study app for the current focus state and blocks sites with
// declarativeNetRequest. Hard-block mode redirects to a block page; warning mode shows a
// warning page that can allow the site for 5 minutes.

const POLL = "poll";
const BLOCK_RULE_BASE = 1000; // dynamic rules 1000+
const ALLOW_RULE_BASE = 2000;

async function config() {
  const { appUrl = "", token = "" } = await chrome.storage.sync.get(["appUrl", "token"]);
  return { appUrl: appUrl.replace(/\/+$/, ""), token };
}

const domainOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
};
const matches = (host, domain) => host === domain || host.endsWith("." + domain);

async function poll() {
  const { appUrl, token } = await config();
  if (!appUrl || !token) {
    await chrome.storage.local.set({ state: null, error: "Not set up: open the extension options." });
    await apply(null);
    return;
  }
  try {
    const res = await fetch(`${appUrl}/api/device/state`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const state = await res.json();
    if (!res.ok || state.error) throw new Error(state.error === "invalid_token" ? "Device token was revoked or is wrong." : state.error || `HTTP ${res.status}`);
    await chrome.storage.local.set({ state, error: null, checkedAt: Date.now() });
    await apply(state);
    // Re-check exactly when the current window/session ends
    if (state.until) chrome.alarms.create("until", { when: Math.max(Date.now() + 1000, Date.parse(state.until) + 2000) });
  } catch (e) {
    // Offline or app unreachable: keep the last known state (fail closed during a known session)
    await chrome.storage.local.set({ error: String(e.message || e), checkedAt: Date.now() });
  }
}

async function apply(state) {
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map((r) => r.id);
  const addRules = [];
  const block = state && state.block && state.enforce !== "off";
  if (block) {
    const page = state.enforce === "warn" ? "warn" : "block";
    (state.blocked_sites || []).forEach((domain, i) => {
      addRules.push({
        id: BLOCK_RULE_BASE + i,
        priority: 1,
        action: { type: "redirect", redirect: { regexSubstitution: `chrome-extension://${chrome.runtime.id}/blocked.html?mode=${page}&url=\\0` } },
        condition: { regexFilter: `^https?://([a-z0-9-]+\\.)*${domain.replace(/\./g, "\\.")}(/.*)?$`, resourceTypes: ["main_frame"] },
      });
    });
    (state.allowed_sites || []).forEach((domain, i) => {
      addRules.push({ id: ALLOW_RULE_BASE + i, priority: 2, action: { type: "allow" }, condition: { requestDomains: [domain], resourceTypes: ["main_frame"] } });
    });
  }
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
  if (block) await sweepTabs(state);
  chrome.action.setBadgeText({ text: block ? (state.enforce === "warn" ? "!" : "ON") : "" });
  chrome.action.setBadgeBackgroundColor({ color: state && state.mode === "focus" ? "#4f46e5" : "#52525b" });
}

// Move already-open distracting tabs to the block page when blocking starts.
async function sweepTabs(state) {
  const { temporaryAllow = {} } = await chrome.storage.session.get("temporaryAllow");
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (!tab.url || !/^https?:/.test(tab.url)) continue;
    const host = domainOf(tab.url);
    if ((state.allowed_sites || []).some((d) => matches(host, d))) continue;
    if (Object.entries(temporaryAllow).some(([d, until]) => until > Date.now() && matches(host, d))) continue;
    if ((state.blocked_sites || []).some((d) => matches(host, d))) {
      const mode = state.enforce === "warn" ? "warn" : "block";
      chrome.tabs.update(tab.id, { url: chrome.runtime.getURL(`blocked.html?mode=${mode}&url=${encodeURIComponent(tab.url)}`) });
    }
  }
}

// Warning mode: "continue anyway" allows one site for 5 minutes (session rule, highest priority).
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  (async () => {
    if (msg.type === "allowFor5") {
      const domain = domainOf(msg.url);
      const id = 3000 + Math.floor(Math.random() * 100000);
      await chrome.declarativeNetRequest.updateSessionRules({ addRules: [{ id, priority: 3, action: { type: "allow" }, condition: { requestDomains: [domain], resourceTypes: ["main_frame"] } }] });
      const { temporaryAllow = {} } = await chrome.storage.session.get("temporaryAllow");
      temporaryAllow[domain] = Date.now() + 5 * 60_000;
      await chrome.storage.session.set({ temporaryAllow });
      chrome.alarms.create(`unallow:${id}`, { delayInMinutes: 5 });
      reply({ ok: true });
    } else if (msg.type === "refresh") {
      await poll();
      reply(await chrome.storage.local.get(["state", "error", "checkedAt"]));
    }
  })();
  return true;
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name.startsWith("unallow:")) {
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [Number(alarm.name.split(":")[1])] });
    const { state } = await chrome.storage.local.get("state");
    if (state) await apply(state);
  } else {
    await poll();
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && (changes.appUrl || changes.token)) poll();
});

function start() {
  chrome.alarms.create(POLL, { periodInMinutes: 0.5 });
  poll();
}
chrome.runtime.onInstalled.addListener(start);
chrome.runtime.onStartup.addListener(start);
