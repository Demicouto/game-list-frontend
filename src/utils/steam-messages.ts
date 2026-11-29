import type { SteamGameSync } from "../types/steam";

export type SteamReturn = { status: "linked" } | { status: "error"; reason: string };

export function parseSteamReturn(url: string): SteamReturn | null {
  try {
    const params = new URL(url).searchParams;
    const status = params.get("status");
    if (status === "linked") return { status };
    if (status === "error") return { status, reason: params.get("reason") ?? "" };
  } catch {
    // URL inválida: tratada como retorno desconhecido.
  }
  return null;
}

const ERROR_MESSAGES: Record<string, string> = {
  steam_already_linked: "Esta conta Steam já está vinculada a outro usuário.",
  invalid_state: "O pedido expirou. Tente vincular de novo.",
  invalid_response: "Não foi possível confirmar a conta na Steam.",
  steam_unavailable: "A Steam está indisponível. Tente de novo em instantes.",
};

export function steamErrorMessage(reason: string): string {
  return Object.hasOwn(ERROR_MESSAGES, reason)
    ? ERROR_MESSAGES[reason]
    : "Não foi possível vincular a conta Steam.";
}

export function importedMessage(count: number): string {
  if (count === 0) return "Nenhum jogo novo para importar.";
  return count === 1 ? "1 jogo importado" : `${count} jogos importados`;
}

export function achievementsMessage(result: SteamGameSync): string {
  if (result.total === 0) return "Este jogo não tem conquistas na Steam.";
  if (result.newlyUnlocked === 0) return "Nenhuma conquista nova.";
  return result.newlyUnlocked === 1
    ? "1 conquista desbloqueada"
    : `${result.newlyUnlocked} conquistas desbloqueadas`;
}
