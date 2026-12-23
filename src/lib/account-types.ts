export const FAVORITE_MODES = ["Гриф", "Анархия", "Duels"] as const;

export type Badge = {
  id: string;
  icon: string;
  name: string;
  desc: string;
  earned: boolean;
};

export type Account = {
  nickname: string;
  createdAt: string;
  discord: string | null;
  telegram: string | null;
  favoriteMode: string | null;
  promoCode: string | null;
  hasRecoveryCode: boolean;
  fortune: { index: number; drawnAt: string } | null;
  badges: Badge[];
};

export type AccountResponse = { account: Account | null; recoveryCode?: string; error?: string };
