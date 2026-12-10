const STORAGE_KEY = "edubridge.session-tab";
const CHANNEL_NAME = "edubridge.session-tab";
const TAB_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PROBE_DELAY_MS = 100;
const PAGE_INSTANCE_ID = createTabId();
const activeChannels = new Set();
let sessionTabIdPromise;

function createTabId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function delay(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function openTabChannel(tabId) {
  if (typeof BroadcastChannel !== "function") return null;

  const channel = new BroadcastChannel(`${CHANNEL_NAME}.${tabId}`);
  channel.addEventListener("message", (event) => {
    const message = event.data;
    if (
      message?.type !== "probe" ||
      message.tabId !== tabId ||
      message.instanceId === PAGE_INSTANCE_ID
    ) {
      return;
    }

    channel.postMessage({
      type: "active",
      tabId,
      probeId: message.probeId,
      instanceId: PAGE_INSTANCE_ID,
    });
  });
  return channel;
}

async function initializeSessionTabId() {
  const stored = sessionStorage.getItem(STORAGE_KEY);
  const tabId = stored && TAB_ID_PATTERN.test(stored) ? stored : createTabId();
  const channel = openTabChannel(tabId);
  if (channel) activeChannels.add(channel);
  if (!channel || !stored || !TAB_ID_PATTERN.test(stored)) {
    sessionStorage.setItem(STORAGE_KEY, tabId);
    return tabId;
  }

  const probeId = createTabId();
  let collisionDetected = false;
  const onMessage = (event) => {
    const message = event.data;
    if (
      message?.type === "active" &&
      message.tabId === tabId &&
      message.probeId === probeId &&
      message.instanceId !== PAGE_INSTANCE_ID
    ) {
      collisionDetected = true;
    }
  };
  channel.addEventListener("message", onMessage);
  channel.postMessage({
    type: "probe",
    tabId,
    probeId,
    instanceId: PAGE_INSTANCE_ID,
  });
  await delay(PROBE_DELAY_MS);
  channel.removeEventListener("message", onMessage);

  if (collisionDetected) {
    channel.close();
    activeChannels.delete(channel);
    const replacementId = createTabId();
    const replacementChannel = openTabChannel(replacementId);
    if (replacementChannel) activeChannels.add(replacementChannel);
    sessionStorage.setItem(STORAGE_KEY, replacementId);
    return replacementId;
  }

  sessionStorage.setItem(STORAGE_KEY, tabId);
  return tabId;
}

export function getSessionTabId() {
  if (!sessionTabIdPromise) {
    sessionTabIdPromise = initializeSessionTabId().catch((error) => {
      sessionTabIdPromise = null;
      throw error;
    });
  }
  return sessionTabIdPromise;
}
