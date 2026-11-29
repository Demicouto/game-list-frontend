import { ApiError, apiClient, type ApiClient } from "./api";
import type { SteamGameSync, SteamLibrarySync, SteamStatus } from "../types/steam";

function validLoginUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.origin === "https://steamcommunity.com" && u.pathname === "/openid/login";
  } catch { return false; }
}

export function steamFailureMessage(failure: unknown, fallback: string): string {
  if (!(failure instanceof ApiError)) return fallback;
  return failure.status === 429 ? "Muitas tentativas. Aguarde um minuto e tente de novo." : failure.message;
}

function invalid(message = "A API retornou dados da Steam inválidos."): never {
  throw new ApiError(502, message, "invalid-response");
}
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function count(value: unknown): number {
  return Number.isInteger(value) && (value as number) >= 0 ? value as number : invalid();
}
function text(value: unknown): string | null {
  return value === null || typeof value === "string" ? value : invalid();
}
function date(value: unknown): string | null {
  const v = text(value);
  return v === null || Number.isFinite(Date.parse(v)) ? v : invalid();
}

function mapStatus(value: unknown): SteamStatus {
  if (!record(value) || typeof value.linked !== "boolean") return invalid();
  return {
    linked: value.linked, steamId: text(value.steamId),
    linkedAt: date(value.linkedAt), syncedAt: date(value.syncedAt),
  };
}

function mapLibrarySync(value: unknown): SteamLibrarySync {
  if (!record(value)) return invalid();
  return { imported: count(value.imported), alreadyInLibrary: count(value.alreadyInLibrary) };
}

function mapGameSync(value: unknown): SteamGameSync {
  if (!record(value)) return invalid();
  return { total: count(value.total), unlocked: count(value.unlocked), newlyUnlocked: count(value.newlyUnlocked) };
}

export function createSteamApi(client: Pick<ApiClient, "request">) {
  return {
    async status(signal?: AbortSignal) {
      return mapStatus(await client.request<unknown>("/steam/status", { signal }));
    },
    // Só devolve URL da Steam: o chamador abre no navegador sem checar de novo.
    async startLink() {
      const value = await client.request<unknown>("/steam/link", { method: "POST" });
      if (!record(value) || typeof value.url !== "string" || !validLoginUrl(value.url)) {
        return invalid("A API retornou uma resposta de vínculo inválida.");
      }
      return value.url;
    },
    async unlink() {
      await client.request<void>("/steam/link", { method: "DELETE" });
    },
    async syncLibrary() {
      return mapLibrarySync(await client.request<unknown>("/steam/sync", { method: "POST" }));
    },
    async syncGame(gameId: string) {
      return mapGameSync(await client.request<unknown>(`/games/${encodeURIComponent(gameId)}/steam-sync`, { method: "POST" }));
    },
  };
}

export const steamApi = createSteamApi(apiClient);
