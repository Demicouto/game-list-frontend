export type SteamStatus = {
  linked: boolean;
  steamId: string | null;
  linkedAt: string | null;
  syncedAt: string | null;
};

export type SteamLibrarySync = { imported: number; alreadyInLibrary: number };

export type SteamGameSync = { total: number; unlocked: number; newlyUnlocked: number };
