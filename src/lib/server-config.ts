export const SERVER_ADDRESS = "rebootgrief.gomc.fun";

export type ModeStatus = {
  id: string;
  online: number | null;
};

export type ServerStatus = {
  online: boolean;
  players: number;
  max: number;
  modes: ModeStatus[];
  fetchedAt: number;
};

export const INITIAL_STATUS: ServerStatus = {
  online: false,
  players: 0,
  max: 0,
  modes: [],
  fetchedAt: 0,
};

export const MODES: { id: string; host: string | null }[] = [
  { id: "grief", host: null },
  { id: "anarchy", host: null },
  { id: "duels", host: null },
];
