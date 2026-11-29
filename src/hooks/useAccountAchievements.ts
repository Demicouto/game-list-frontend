import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { achievementsApi } from "../services/achievements-api";
import type { AchievementProgress } from "../types/achievement";
import type { Game } from "../types/game";

export type AccountAchievements = {
  loading: boolean;
  // Total desbloqueado somando todos os jogos.
  unlocked: number;
  // Jogos com pelo menos uma conquista desbloqueada.
  gamesWithUnlocks: number;
  // Jogos com todas as conquistas desbloqueadas.
  completedGames: number;
  byGame: Record<string, AchievementProgress>;
};

// Quanto tempo o resultado guardado vale antes de perguntar de novo ao back.
const FRESH_FOR_MS = 60_000;
// Quantos pedidos de progresso vão ao back ao mesmo tempo (o servidor gratuito sofre com dezenas de uma vez).
const PARALLEL_REQUESTS = 6;

// Memória compartilhada entre as telas (Perfil e Conquistas): o último progresso conhecido de cada jogo.
// O back só informa o progresso jogo a jogo; guardar evita refazer dezenas de pedidos a cada visita.
const cache = new Map<string, { progress: AchievementProgress; fetchedAt: number }>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());

// Atualiza um jogo na memória (por exemplo, ao marcar uma conquista), sem refazer os pedidos dos outros.
export function setCachedGameProgress(gameId: string, progress: AchievementProgress) {
  cache.set(gameId, { progress, fetchedAt: Date.now() });
  notify();
}

function splitIds(ids: string) {
  return ids ? ids.split(",") : [];
}

function summarize(ids: string[], loading: boolean): AccountAchievements {
  const byGame: Record<string, AchievementProgress> = {};
  for (const id of ids) {
    const entry = cache.get(id);
    if (entry) byGame[id] = entry.progress;
  }
  const values = Object.values(byGame);
  return {
    loading,
    unlocked: values.reduce((sum, item) => sum + item.unlocked, 0),
    gamesWithUnlocks: values.filter(item => item.unlocked > 0).length,
    completedGames: values.filter(item => item.total > 0 && item.unlocked === item.total).length,
    byGame,
  };
}

// Executa as tarefas no máximo `limit` por vez.
async function inBatches<T>(items: T[], limit: number, task: (item: T) => Promise<void>) {
  let next = 0;
  const worker = async () => { while (next < items.length) await task(items[next++]); };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

// Soma as conquistas da conta. Mostra na hora o último resultado guardado e só pergunta ao back
// pelos jogos que ainda não estão na memória ou cujo resultado tem mais de 1 minuto.
// Um jogo cujo progresso falhar fica de fora da soma, em vez de derrubar a tela.
export function useAccountAchievements(games: Game[]): AccountAchievements {
  const ids = games.map(game => game.id).join(",");
  const [state, setState] = useState<AccountAchievements>(() => {
    const list = splitIds(ids);
    return summarize(list, list.some(id => !cache.has(id)));
  });

  // Acompanha as mudanças feitas por outras telas (ex.: uma conquista marcada).
  useEffect(() => {
    const listener = () => setState(previous => summarize(splitIds(ids), previous.loading));
    listeners.add(listener);
    listener();
    return () => { listeners.delete(listener); };
  }, [ids]);

  useFocusEffect(useCallback(() => {
    const list = splitIds(ids);
    const now = Date.now();
    const stale = list.filter(id => {
      const entry = cache.get(id);
      return !entry || now - entry.fetchedAt > FRESH_FOR_MS;
    });
    if (stale.length === 0) {
      setState(summarize(list, false));
      return;
    }
    const controller = new AbortController();
    // Se já há algo na memória, mostra enquanto atualiza; "carregando" só quando falta algum jogo.
    setState(summarize(list, list.some(id => !cache.has(id))));
    void inBatches(stale, PARALLEL_REQUESTS, async id => {
      if (controller.signal.aborted) return;
      try {
        const progress = await achievementsApi.progress(id, controller.signal);
        cache.set(id, { progress, fetchedAt: Date.now() });
      } catch {
        // Fica de fora (ou com o valor antigo); a próxima visita tenta de novo.
      }
    }).then(() => {
      if (controller.signal.aborted) return;
      setState(summarize(list, false));
      notify();
    });
    return () => controller.abort();
  }, [ids]));

  return state;
}
