import { SERVER_ADDRESS, MODES, type ServerStatus } from "./server-config";

type HostStatus = { online: boolean; players: number; max: number };

type StatusResponse = {
  online?: boolean;
  players?: { online?: number; max?: number };
};

const SOURCES = [
  "https://api.mcstatus.io/v2/status/java/",
  "https://api.mcsrvstat.us/3/",
];

async function fetchFrom(source: string, host: string): Promise<HostStatus> {
  const res = await fetch(`${source}${encodeURIComponent(host)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`status ${res.status}`);
  const data = (await res.json()) as StatusResponse;
  if (typeof data.online !== "boolean") throw new Error("unexpected status response");
  return {
    online: data.online,
    players: typeof data.players?.online === "number" ? data.players.online : 0,
    max: typeof data.players?.max === "number" ? data.players.max : 0,
  };
}

async function fetchOne(host: string): Promise<HostStatus> {
  let lastError: unknown;
  for (const source of SOURCES) {
    try {
      return await fetchFrom(source, host);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export async function getServerStatus(): Promise<ServerStatus> {
  const hosts = MODES.map((m) => m.host ?? SERVER_ADDRESS);
  const unique = Array.from(new Set(hosts));

  const results = await Promise.allSettled(unique.map((h) => fetchOne(h)));
  const byHost = new Map<string, HostStatus>();
  unique.forEach((h, i) => {
    const r = results[i];
    if (r.status === "fulfilled") byHost.set(h, r.value);
  });

  const main = byHost.get(SERVER_ADDRESS) ?? Array.from(byHost.values())[0] ?? null;
  if (byHost.size === 0) throw new Error("status unavailable");

  const modes = MODES.map((m) => {
    const host = m.host ?? SERVER_ADDRESS;
    const r = byHost.get(host);
    const perModeKnown = m.host != null && m.host !== SERVER_ADDRESS;
    return { id: m.id, online: perModeKnown ? (r?.players ?? null) : null };
  });

  return {
    online: main ? main.online : true,
    players: main ? main.players : 0,
    max: main ? main.max : 0,
    modes,
    fetchedAt: Date.now(),
  };
}
