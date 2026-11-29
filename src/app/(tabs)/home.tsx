import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { GameCard } from "../../components/GameCard";
import { GameCover } from "../../components/GameCover";
import { GameStatusSheet } from "../../components/GameStatusSheet";
import { GamesFeedback } from "../../components/GamesFeedback";
import { AppDialog } from "../../components/AppDialog";
import { BottomNav, BOTTOM_NAV_SPACE } from "../../components/BottomNav";
import { useGames, type StatKey } from "../../context/GamesContext";
import { useAuth } from "../../context/AuthContext";

const STATS: { key: StatKey; label: string; icon: keyof typeof Ionicons.glyphMap; color: string; box: string }[] = [
  { key: "playing", label: "Jogando", icon: "game-controller-outline", color: "#60A5FA", box: "bg-[#12233A]" },
  { key: "completed", label: "Concluídos", icon: "checkmark-circle-outline", color: "#34D399", box: "bg-[#0F2A24]" },
  { key: "paused", label: "Pausados", icon: "pause-circle-outline", color: "#FBBF24", box: "bg-[#2B2010]" },
  { key: "favorites", label: "Favoritos", icon: "heart", color: "#F87171", box: "bg-[#2B141C]" },
];

export function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { games, stats, loading, error, warning, reload } = useGames();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notificationsSoon, setNotificationsSoon] = useState(false);
  const featured = games.find(game => game.status === "playing") ?? games[0];
  return (
    <View className="flex-1 bg-[#111318]">
      <StatusBar style="light" />
      <SafeAreaView edges={["top", "left", "right"]} className="flex-1">
        <ScrollView contentContainerStyle={{ paddingBottom: BOTTOM_NAV_SPACE + insets.bottom }}>
          <View className="flex-row items-center justify-between px-5 pt-4">
            <View className="flex-1 pr-4">
              <Text className="text-[32px] font-extrabold tracking-[-0.5px] text-[#E5E7EB]">Olá, {user?.name}</Text>
              <Text className="mt-0.5 text-base text-[#9CA3AF]">Pronto para jogar hoje?</Text>
            </View>
            <View className="flex-row gap-2">
              <Pressable onPress={() => setNotificationsSoon(true)} accessibilityRole="button" accessibilityLabel="Notificações"
                className="h-11 w-11 items-center justify-center rounded-full border-2 border-[#243149] bg-[#181D28] active:opacity-80">
                <Ionicons name="notifications-outline" size={20} color="#E5E7EB" accessible={false} />
              </Pressable>
              <Pressable onPress={() => router.push("/settings")} accessibilityRole="button" accessibilityLabel="Abrir configurações"
                className="h-11 w-11 items-center justify-center rounded-full border-2 border-[#243149] bg-[#181D28] active:opacity-80">
                <Ionicons name="settings-outline" size={20} color="#E5E7EB" accessible={false} />
              </Pressable>
            </View>
          </View>
          {(loading || error || warning || games.length === 0) && <GamesFeedback loading={loading} error={error} warning={warning}
            empty={games.length === 0} retry={() => void reload()} onAdd={() => router.push("/game/add")} />}
          {!loading && !error && <>
            {featured && <View className="mx-5 mt-5 h-[208px] overflow-hidden rounded-[28px] bg-[#1C2029]">
              <GameCover cover={featured.cover} coverUrl={featured.coverUrl} />
              <LinearGradient pointerEvents="none" colors={["transparent", "rgba(17,19,24,0.95)"]} style={StyleSheet.absoluteFill} />
              <View className="absolute bottom-4 left-5 right-5 flex-row items-end justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-sky-400">{featured.status === "playing" ? "Continue jogando" : "Da sua biblioteca"}</Text>
                  <Text numberOfLines={1} className="mt-1 text-[26px] font-extrabold text-white">{featured.title}</Text>
                  <Text className="mt-2 text-sm font-semibold text-[#D1D5DB]">{featured.platform}</Text>
                </View>
                <Pressable onPress={() => router.push({ pathname: "/game/[gamesid]", params: { gamesid: featured.id } })}
                  accessibilityRole="button" accessibilityLabel={`Abrir ${featured.title}`}
                  className="h-14 w-14 items-center justify-center rounded-full bg-blue-500 active:opacity-85">
                  <Ionicons name="arrow-forward" size={24} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>}
            <View className="mt-5 flex-row gap-2.5 px-5">
              {STATS.map(item => <View key={item.key} className="flex-1 items-center rounded-2xl bg-[#171A22] px-1 py-4">
                <View className={`h-10 w-10 items-center justify-center rounded-xl ${item.box}`}><Ionicons name={item.icon} size={22} color={item.color} /></View>
                <Text className="mt-2 text-[30px] font-extrabold text-[#E5E7EB]">{stats[item.key]}</Text>
                <Text className="text-[13px] text-[#9CA3AF]">{item.label}</Text>
              </View>)}
            </View>
            {games.length > 0 && <>
              <View className="mt-7 flex-row items-center justify-between px-5">
                <Text className="text-xl font-bold text-[#E5E7EB]">Meus jogos</Text>
                <Pressable onPress={() => router.push("/games")} accessibilityRole="link" hitSlop={8}><Text className="font-semibold text-sky-400">Ver todos</Text></Pressable>
              </View>
              <FlatList horizontal data={games} keyExtractor={game => game.id} showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14 }} ItemSeparatorComponent={() => <View style={{ width: 14 }} />}
                renderItem={({ item }) => <GameCard game={item} width={128}
                  onPress={() => router.push({ pathname: "/game/[gamesid]", params: { gamesid: item.id } })} onBadgePress={() => setSelectedId(item.id)} />} />
            </>}
          </>}
        </ScrollView>
      </SafeAreaView>
      <BottomNav active="home" />
      <AppDialog visible={notificationsSoon} title="Notificações" message="Em breve." onClose={() => setNotificationsSoon(false)} />
      <GameStatusSheet gameId={selectedId} onClose={() => setSelectedId(null)} />
    </View>
  );
}
export default HomeScreen;
