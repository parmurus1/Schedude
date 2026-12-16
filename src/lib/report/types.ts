export type WeeklyData = {
  weekStart: string; // segunda
  weekEnd: string; // domingo
  partial: boolean; // semana ainda em andamento
  habits: { name: string; done: number; required: number }[];
  habitDaily: { date: string; done: number; required: number }[];
  tasks: { created: number; done: number; byDay: { date: string; criadas: number; concluidas: number }[] };
  wins: { written: number; done: number; days: number };
  training: {
    done: number;
    planned: number;
    changes: string[];
    exercises: { name: string; unit: "reps" | "seconds"; best: number; prevBest: number | null }[];
  };
  nutrition: { daysLogged: number; avgKcal: number | null; avgProtein: number | null; kcalRange: [number, number] | null; proteinRange: [number, number] | null };
  money: { spent: number; income: number; byCategory: { name: string; value: number }[]; pots: { name: string; balance: number; target: number | null }[] };
  journal: { entries: number; avgSleep: number | null; avgEnergy: number | null; avgMood: number | null };
};
