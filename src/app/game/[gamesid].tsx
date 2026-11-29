import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { SelectField, type SelectOption } from "../../components/SelectField";
import { GameCover } from "../../components/GameCover";
import { GamesFeedback } from "../../components/GamesFeedback";
import { useGames } from "../../context/GamesContext";
import { useLibraryGame } from "../../hooks/useLibraryGame";
import { ApiError } from "../../services/api";
import { achievementsApi } from "../../services/achievements-api";
import { isLocalCoverUri } from "../../services/local-covers";
import type { Achievement } from "../../types/achievement";
import type { GameStatus } from "../../types/game";

const STATUSES: SelectOption<GameStatus | "none">[] = [
  { value: "wishlist", label: "Quero jogar" }, { value: "playing", label: "Jogando" },
  { value: "paused", label: "Pausado" }, { value: "completed", label: "Concluído" },
  { value: "none", label: "Sem status" },
];

// Cor da bolinha e do texto do status (no Figma, "Jogando" em azul-claro).
const STATUS_COLORS: Record<GameStatus | "none", string> = {
  playing: "#7BD0FF", completed: "#34D399", paused: "#FBBF24", wishlist: "#C084FC", none: "#C1C6D5",
};

type AchievementsSummary = { unlocked: number; total: number; percent: number; latest: Achievement | null };

function summarize(items: Achievement[]): AchievementsSummary {
  const done = items.filter(item => item.unlocked);
  const latest = done.reduce<Achievement | null>((best, item) =>
    !best || (item.unlockedAt ?? "") > (best.unlockedAt ?? "") ? item : best, null);
  return {
    unlocked: done.length,
    total: items.length,
    percent: items.length ? Math.round((done.length / items.length) * 100) : 0,
    latest,
  };
}

export default function GamePage() {
  const { gamesid } = useLocalSearchParams<{ gamesid: string }>();
  const { revision } = useGames();
  return <GameDetail key={`${revision}:${gamesid}`} id={gamesid} />;
}

function GameDetail({ id }: { id: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const record = useLibraryGame(id);
  const { setStatus, toggleFavorite, setRating, removeGame, warning } = useGames();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  // Nota otimista: as estrelas mudam na hora e o envio ao back acontece meio segundo depois do último toque.
  // ratingDraft: null = sem alteração pendente (mostra a nota salva). 0 = sem nota.
  const [ratingDraft, setRatingDraft] = useState<number | null>(null);
  const ratingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ratingWanted = useRef<number | null>(null); // última nota escolhida
  const ratingConfirmed = useRef<number>(0); // última nota confirmada pelo back
  const ratingFlushing = useRef(false);
  useEffect(() => () => { if (ratingTimer.current) clearTimeout(ratingTimer.current); }, []);
  // Fora de um envio, a nota confirmada acompanha o que está salvo na biblioteca.
  if (!ratingFlushing.current && ratingWanted.current === null) ratingConfirmed.current = record.game?.rating ?? 0;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  // Recarrega as conquistas sempre que a tela volta ao foco (por exemplo, ao voltar das Conquistas).
  const [achievements, setAchievements] = useState<AchievementsSummary | null>(null);
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    achievementsApi.list(id, controller.signal)
      .then(items => { if (!controller.signal.aborted) setAchievements(summarize(items)); })
      .catch(() => { /* Sem a lista, o cartão mostra só o atalho. */ });
    return () => controller.abort();
  }, [id]));
  async function run(action: () => Promise<unknown>, done?: () => void) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError(null);
    try { await action(); if (mounted.current) done?.(); }
    catch (failure) { if (mounted.current) setError(failure instanceof ApiError ? failure.message : "Não foi possível alterar o jogo. Tente novamente."); }
    finally { pending.current = false; if (mounted.current) setBusy(false); }
  }
  const game = record.game;
  if (record.loading || record.error) return <SafeAreaView className="flex-1 bg-[#111318]">
    <GamesFeedback loading={record.loading} error={record.error} retry={record.retry} />
    <Pressable onPress={() => router.replace("/library")} accessibilityRole="button" className="items-center p-4"><Text className="text-blue-400">Voltar à biblioteca</Text></Pressable>
  </SafeAreaView>;
  if (!game) return <SafeAreaView className="flex-1 items-center justify-center bg-[#111318] px-5">
    <StatusBar style="light" />
    <Ionicons name="game-controller-outline" size={48} color="#717B8D" />
    <Text className="mt-4 text-xl font-bold text-white">Jogo não encontrado</Text>
    <Text className="mt-2 text-center text-sm text-[#9CA3AF]">Este jogo não está disponível na sua biblioteca.</Text>
    <Pressable onPress={() => router.replace("/library")} accessibilityRole="button" className="mt-6 rounded-xl bg-blue-600 px-6 py-4"><Text className="font-bold text-white">Voltar à biblioteca</Text></Pressable>
  </SafeAreaView>;

  const savedRating = game.rating ?? 0;
  const shownRating = ratingDraft ?? savedRating;

  // Envia até a última nota escolhida bater com a confirmada pelo back. Só um envio por vez.
  async function flushRating() {
    if (ratingFlushing.current) return; // o envio em andamento já vai pegar a nota mais nova ao terminar
    ratingFlushing.current = true;
    setError(null);
    try {
      while (mounted.current && ratingWanted.current !== null && ratingWanted.current !== ratingConfirmed.current) {
        const value = ratingWanted.current;
        await setRating(game!.id, value);
        ratingConfirmed.current = value;
      }
    } catch (failure) {
      ratingWanted.current = null; // volta para a nota salva
      if (mounted.current) setError(failure instanceof ApiError ? failure.message : "Não foi possível salvar a nota. Tente novamente.");
    } finally {
      ratingFlushing.current = false;
    }
    // Terminou e não há toque novo esperando: as estrelas voltam a seguir a nota salva.
    if (mounted.current && !ratingTimer.current) {
      ratingWanted.current = null;
      setRatingDraft(null);
    }
  }

  function pickRating(star: number) {
    const next = star === shownRating ? 0 : star; // tocar na estrela atual tira a nota
    ratingWanted.current = next;
    setRatingDraft(next);
    if (ratingTimer.current) clearTimeout(ratingTimer.current);
    ratingTimer.current = setTimeout(() => {
      ratingTimer.current = null;
      void flushRating();
    }, 500);
  }

  const statusKey = game.status ?? "none";
  const openAchievements = () => router.push({ pathname: "/game/achievements", params: { gameId: game.id } });
  const hasAchievements = !!achievements && achievements.total > 0;

  return (
    <View className="flex-1 bg-[#111318]">
      <StatusBar style="light" />
      <SafeAreaView edges={["left", "right"]} className="flex-1">
        <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 24 }}>
          {/* Imagem do topo, escurecendo até o fundo */}
          <View style={{ height: 296 + insets.top }} className="overflow-hidden bg-[#1C2029]">
            <GameCover cover={game.cover} coverUrl={game.coverUrl} iconSize={72} />
            <LinearGradient pointerEvents="none" colors={["#11131866", "#11131880", "#111318"]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
            <LinearGradient pointerEvents="none" colors={["#11131800", "#111318E5", "#111318"]} locations={[0, 0.5, 1]}
              style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 112 }} />
            <View className="absolute left-4 right-4 flex-row items-center justify-between" style={{ top: insets.top + 16 }}>
              <Pressable onPress={() => router.canGoBack() ? router.back() : router.replace("/library")} accessibilityRole="button" accessibilityLabel="Voltar"
                className="h-10 w-10 items-center justify-center rounded-full bg-[#0C0E12B2] active:opacity-80">
                <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
              </Pressable>
              <Pressable onPress={() => void run(() => toggleFavorite(game.id))} disabled={busy} accessibilityRole="button"
                accessibilityLabel={game.favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"} accessibilityState={{ selected: game.favorite, disabled: busy, busy }}
                className="h-10 w-10 items-center justify-center rounded-full bg-[#0C0E12B2] active:opacity-80">
                <Ionicons name={game.favorite ? "heart" : "heart-outline"} size={20} color={game.favorite ? "#F87171" : "#FFFFFF"} />
              </Pressable>
            </View>
          </View>

          <View className="-mt-2 gap-3.5 px-4">
            {/* Título e desenvolvedora */}
            <View>
              <Text accessibilityRole="header" className="text-2xl font-extrabold tracking-[-0.6px] text-[#E2E2E8]">{game.title}</Text>
              {game.developer ? <Text className="mt-1 text-[13px] font-medium text-[#C1C6D5]">{game.developer}</Text> : null}
            </View>

            {/* Etiquetas */}
            <View className="flex-row flex-wrap gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full bg-[#282A2E] px-3 py-1">
                <Ionicons name="game-controller" size={12} color="#ABC7FF" />
                <Text className="text-xs font-semibold tracking-[0.24px] text-[#ABC7FF]">{game.platform}</Text>
              </View>
              {game.genre ? (
                <View className="rounded-full bg-[#282A2E] px-3 py-1">
                  <Text className="text-xs font-semibold tracking-[0.24px] text-[#C1C6D5]">{game.genre}</Text>
                </View>
              ) : null}
            </View>

            {error && <Text accessibilityRole="alert" className="text-sm text-red-400">{error}</Text>}
            {warning && <Text accessibilityRole="alert" className="text-sm text-amber-400">{warning}</Text>}

            {/* Minha nota: estrelas à esquerda e a nota numa caixa à direita (sem cortes) */}
            <View className="flex-row items-center justify-between rounded-xl bg-[#1E2024] p-3.5">
              <View>
                <Text className="text-[11px] font-semibold uppercase tracking-[0.55px] text-[#C1C6D5]">Minha nota</Text>
                <View className="mt-1 flex-row gap-1" accessibilityRole="radiogroup" accessibilityLabel="Minha nota">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Pressable key={star} onPress={() => pickRating(star)} hitSlop={8}
                      accessibilityRole="radio" accessibilityState={{ checked: shownRating === star }}
                      accessibilityLabel={`${star} de 5 estrelas`} accessibilityHint={shownRating === star ? "Toque de novo para remover a nota" : undefined}
                      className="active:opacity-70">
                      <Ionicons name={star <= shownRating ? "star" : "star-outline"} size={17} color="#FFB95F" />
                    </Pressable>
                  ))}
                </View>
              </View>
              <View className="flex-row items-baseline gap-0.5 rounded-lg bg-[#33353999] px-3 py-1.5">
                <Text style={{ fontSize: 28, lineHeight: 34 }} className="font-extrabold tracking-[-0.7px] text-[#E2E2E8]">{shownRating > 0 ? shownRating : "—"}</Text>
                <Text style={{ fontSize: 12, lineHeight: 16 }} className="font-semibold text-[#C1C6D5]">/5</Text>
              </View>
            </View>

            <SelectField label="Status" value={statusKey} options={STATUSES} disabled={busy} accentColor={STATUS_COLORS[statusKey]}
              onChange={status => void run(() => setStatus(game.id, status === "none" ? null : status))} />

            {/* Progresso de conquistas: abre a tela de Conquistas */}
            <Pressable onPress={openAchievements} accessibilityRole="button"
              accessibilityLabel={hasAchievements ? `Progresso de conquistas: ${achievements.unlocked} de ${achievements.total}` : "Conquistas"}
              className="rounded-xl bg-[#1E2024] p-3.5 active:opacity-85">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Ionicons name="sync-outline" size={15} color="#ABC7FF" />
                  <Text className="text-sm font-semibold text-[#E2E2E8]">Progresso</Text>
                </View>
                {hasAchievements ? <Text className="text-xl font-bold tracking-[-0.2px] text-[#7BD0FF]">{achievements.percent}%</Text>
                  : <Ionicons name="chevron-forward" size={16} color="#C1C6D5" />}
              </View>
              {hasAchievements ? <>
                <View className="mt-3.5 h-2.5 overflow-hidden rounded-full bg-[#333539]">
                  <LinearGradient colors={["#448FFD", "#00A6E0", "#7BD0FF"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={{ width: `${achievements.percent}%`, height: "100%", borderRadius: 999 }} />
                </View>
                <View className="mt-4 flex-row gap-2">
                  {[
                    { label: "Conquistas", value: `${achievements.unlocked}/${achievements.total}`, icon: "trophy" as const, color: "#FFB95F" },
                    { label: "Faltam", value: String(achievements.total - achievements.unlocked), icon: "lock-closed-outline" as const, color: "#ABC7FF" },
                  ].map(item => (
                    <View key={item.label} className="flex-1 flex-row items-center gap-2 rounded-lg bg-[#1A1C20] p-2">
                      <View className="h-9 w-9 items-center justify-center rounded-lg bg-[#282A2E]">
                        <Ionicons name={item.icon} size={16} color={item.color} />
                      </View>
                      <View>
                        <Text className="text-[11px] font-medium tracking-[0.33px] text-[#C1C6D5]">{item.label}</Text>
                        <Text className="text-base font-bold text-[#E2E2E8]">{item.value}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </> : (
                <Text className="mt-2 text-xs text-[#C1C6D5]">{achievements ? "Nenhuma conquista cadastrada" : "Ver conquistas"}</Text>
              )}
            </Pressable>

            {/* Última conquista desbloqueada */}
            {achievements?.latest ? (
              <Pressable onPress={openAchievements} accessibilityRole="button" accessibilityLabel={`Última conquista desbloqueada: ${achievements.latest.title}`}
                className="flex-row items-center gap-3 rounded-xl bg-[#1A1C20] p-2 active:opacity-85">
                <View className="h-10 w-10 items-center justify-center rounded-lg bg-[#333539]">
                  <Ionicons name="medal" size={18} color="#FFB95F" />
                </View>
                <View className="flex-1 items-center">
                  <Text className="text-sm font-medium text-[#E2E2E8]" numberOfLines={1}>{achievements.latest.title}</Text>
                  <Text className="text-[11px] font-medium tracking-[0.33px] text-[#C1C6D5]">Última conquista desbloqueada</Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color="#C1C6D5" />
              </Pressable>
            ) : null}

            {isLocalCoverUri(game.cover?.uri) && <Text className="text-xs text-[#9CA3AF]">Esta capa está disponível somente neste dispositivo.</Text>}

            <View className="gap-3 pt-2">
              <Pressable disabled={busy} onPress={() => router.push({ pathname: "/game/add", params: { editId: game.id } })} accessibilityRole="button"
                className="flex-row items-center justify-center gap-2 rounded-xl bg-[#282A2E] px-5 py-3.5 active:opacity-85">
                <Ionicons name="pencil" size={14} color="#ABC7FF" />
                <Text className="text-sm font-bold text-[#E2E2E8]">Editar jogo</Text>
              </Pressable>
              <Pressable disabled={busy} onPress={() => setConfirmDelete(true)} accessibilityRole="button"
                className="items-center justify-center rounded-xl border border-red-400/40 px-5 py-3.5 active:opacity-85">
                <Text className="text-sm font-bold text-red-400">Excluir jogo</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      <Modal visible={confirmDelete} transparent animationType="fade" onRequestClose={() => { if (!busy) setConfirmDelete(false); }}>
        <View className="flex-1 justify-end bg-black/60">
          <View accessibilityViewIsModal className="gap-4 rounded-t-[28px] bg-[#171A22] p-5" style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
            <Text className="text-xl font-bold text-white">Excluir este jogo?</Text>
            <Text className="text-base text-[#9CA3AF]">O jogo será removido da sua biblioteca. Essa ação não pode ser desfeita.</Text>
            {error && <Text accessibilityRole="alert" className="text-sm text-red-400">{error}</Text>}
            <Pressable disabled={busy} onPress={() => void run(() => removeGame(game.id), () => router.replace("/library"))}
              accessibilityRole="button" accessibilityLabel="Confirmar exclusão" accessibilityState={{ disabled: busy, busy }} className="items-center rounded-2xl bg-red-600 p-4">
              <Text className="font-bold text-white">{busy ? "Excluindo…" : "Confirmar exclusão"}</Text>
            </Pressable>
            <Pressable disabled={busy} onPress={() => setConfirmDelete(false)} accessibilityRole="button" className="items-center p-4"><Text className="font-bold text-white">Cancelar</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
