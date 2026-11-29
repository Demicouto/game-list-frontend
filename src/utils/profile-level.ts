// Regra do nível da conta, somando as conquistas desbloqueadas em todos os jogos.
// Cada nível exige 10 conquistas a mais que o anterior: do 1 para o 2 são 10, do 2 para o 3 são 20, do 3 para o 4 são 30…
// Totais acumulados para alcançar cada nível: 2 → 10, 3 → 30, 4 → 60, 5 → 100, 10 → 450, 20 → 1.900.
// Se o back passar a calcular o nível, basta trocar este arquivo.
export const LEVEL_STEP = 10;

const TITLES: { from: number; title: string }[] = [
  { from: 20, title: "Mítico" },
  { from: 15, title: "Triunfante" },
  { from: 10, title: "Mestre dos Reinos" },
  { from: 6, title: "Veterano" },
  { from: 3, title: "Explorador" },
  { from: 1, title: "Novato" },
];

export type ProfileLevel = {
  level: number;
  title: string;
  // Conquistas já feitas dentro do nível atual e quantas o nível exige para o próximo (10 × nível atual).
  current: number;
  needed: number;
};

// Total acumulado de conquistas para chegar ao nível informado: 10 × (1 + 2 + … + (nível − 1)).
export function achievementsForLevel(level: number): number {
  return (LEVEL_STEP * (level - 1) * level) / 2;
}

export function profileLevel(unlockedAchievements: number): ProfileLevel {
  const total = Math.max(0, Math.floor(unlockedAchievements));
  let level = 1;
  while (achievementsForLevel(level + 1) <= total) level += 1;
  const title = TITLES.find(item => level >= item.from)?.title ?? "Novato";
  return { level, title, current: total - achievementsForLevel(level), needed: LEVEL_STEP * level };
}
