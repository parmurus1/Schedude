/**
 * Biblioteca de calistenia em casa, organizada em LINHAS DE PROGRESSÃO.
 * Cada grupo é uma escada: level 1 é o mais fácil. O gerador escolhe o nível de partida
 * e a progressão sobe de nível quando o topo é sustentado por duas semanas.
 *
 * Fonte única: o seed SQL (supabase/migrations/*_seed_exercises.sql) é gerado daqui
 * com `node scripts/build-exercise-seed.mjs`.
 */

export type Pattern = "empurrar" | "puxar" | "pernas" | "core" | "aquecimento" | "desaquecimento";
export type Unit = "reps" | "seconds";
export type Equipment = "barra_porta" | "paralelas" | "elasticos" | "halteres" | "mochila";

export type Exercise = {
  slug: string;
  name: string;
  group: string;
  level: number;
  pattern: Pattern;
  unit: Unit;
  unilateral?: boolean;
  equipment?: Equipment;
  cues: string;
};

export const EXERCISES: Exercise[] = [
  // ---------------- EMPURRAR ----------------
  { slug: "flexao-inclinada", name: "Flexão inclinada (mãos na cadeira/mesa)", group: "push", level: 1, pattern: "empurrar", unit: "reps", cues: "Corpo reto da cabeça ao calcanhar, peito desce até a borda, cotovelos a ~45°." },
  { slug: "flexao", name: "Flexão", group: "push", level: 2, pattern: "empurrar", unit: "reps", cues: "Mãos na largura dos ombros, glúteo contraído, peito quase no chão, sobe empurrando o chão." },
  { slug: "flexao-fechada", name: "Flexão fechada (diamante)", group: "push", level: 3, pattern: "empurrar", unit: "reps", cues: "Mãos juntas sob o peito, cotovelos rentes ao corpo. Mais tríceps." },
  { slug: "flexao-declinada", name: "Flexão declinada (pés na cadeira)", group: "push", level: 4, pattern: "empurrar", unit: "reps", cues: "Pés elevados, abdômen firme para o quadril não cair. Mais ombro e peito superior." },
  { slug: "pike-push-up", name: "Pike push-up", group: "push", level: 5, pattern: "empurrar", unit: "reps", cues: "Quadril alto em V invertido, cabeça desce entre as mãos. Prepara para a parada de mão." },
  { slug: "mergulho-paralelas", name: "Mergulho nas paralelas", group: "push", level: 6, pattern: "empurrar", unit: "reps", equipment: "paralelas", cues: "Desce até o ombro ficar na altura do cotovelo, tronco levemente à frente." },

  // ---------------- PUXAR (gargalo sem barra) ----------------
  { slug: "remada-isometrica-batente", name: "Remada isométrica no batente", group: "row", level: 1, pattern: "puxar", unit: "seconds", cues: "Segure os dois lados do batente, incline para trás e puxe o peito em direção à porta. Segure firme, escápulas juntas." },
  { slug: "remada-mochila", name: "Remada curvada com mochila", group: "row", level: 2, pattern: "puxar", unit: "reps", cues: "Mochila com livros/garrafas. Tronco inclinado, costas retas, puxe a mochila até o umbigo." },
  { slug: "remada-mesa-toalha", name: "Remada na mesa com toalha", group: "row", level: 3, pattern: "puxar", unit: "reps", cues: "Deitado sob uma mesa firme, toalha presa por cima; joelhos dobrados. Puxe o peito em direção à mesa. TESTE a firmeza da mesa antes." },
  { slug: "remada-mesa-pernas-estendidas", name: "Remada na mesa, pernas estendidas", group: "row", level: 4, pattern: "puxar", unit: "reps", cues: "Mesma remada com o corpo reto e pernas esticadas: mais carga." },
  { slug: "remada-australiana-barra", name: "Remada australiana na barra baixa", group: "row", level: 5, pattern: "puxar", unit: "reps", equipment: "barra_porta", cues: "Barra na altura do quadril (porta), corpo reto, peito vai até a barra." },

  { slug: "face-pull-toalha", name: "Face pull isométrico com toalha", group: "rear", level: 1, pattern: "puxar", unit: "seconds", cues: "Toalha enrolada no batente/pé da cama, puxe em direção ao rosto abrindo os cotovelos. Segure contraindo a parte de trás dos ombros." },
  { slug: "y-t-w-chao", name: "Y-T-W deitado de bruços", group: "rear", level: 2, pattern: "puxar", unit: "reps", cues: "De bruços, braços formam Y, depois T, depois W, polegares para cima. Cada letra = 1 rep." },
  { slug: "negativa-barra", name: "Barra fixa negativa", group: "rear", level: 3, pattern: "puxar", unit: "reps", equipment: "barra_porta", cues: "Suba com ajuda de uma cadeira, desça devagar (3–5 s) até os braços esticarem." },
  { slug: "barra-fixa", name: "Barra fixa", group: "rear", level: 4, pattern: "puxar", unit: "reps", equipment: "barra_porta", cues: "Pegada pronada, queixo acima da barra, desce controlado." },

  // ---------------- PERNAS ----------------
  { slug: "agachamento", name: "Agachamento livre", group: "squat", level: 1, pattern: "pernas", unit: "reps", cues: "Pés na largura dos ombros, joelhos acompanham a ponta dos pés, desce até a coxa paralela." },
  { slug: "agachamento-pausa", name: "Agachamento com pausa (3 s embaixo)", group: "squat", level: 2, pattern: "pernas", unit: "reps", cues: "Mesmo agachamento, segurando 3 segundos no fundo." },
  { slug: "agachamento-unilateral-cadeira", name: "Agachamento unilateral sentando na cadeira", group: "squat", level: 3, pattern: "pernas", unit: "reps", unilateral: true, cues: "Uma perna só, desce devagar até sentar e levanta sem impulso. Reps por perna." },
  { slug: "pistol-assistido", name: "Pistol assistido (segurando no batente)", group: "squat", level: 4, pattern: "pernas", unit: "reps", unilateral: true, cues: "Agachamento numa perna só, a outra estendida à frente, mãos no batente para equilíbrio." },

  { slug: "afundo", name: "Afundo alternado", group: "lunge", level: 1, pattern: "pernas", unit: "reps", unilateral: true, cues: "Passo à frente, joelho de trás quase no chão, tronco reto. Reps por perna." },
  { slug: "bulgaro-cadeira", name: "Agachamento búlgaro (pé de trás na cadeira)", group: "lunge", level: 2, pattern: "pernas", unit: "reps", unilateral: true, cues: "Pé de trás apoiado na cadeira, desce na vertical. Reps por perna." },
  { slug: "bulgaro-mochila", name: "Búlgaro com mochila", group: "lunge", level: 3, pattern: "pernas", unit: "reps", unilateral: true, equipment: "mochila", cues: "Búlgaro segurando a mochila com peso no peito." },

  { slug: "ponte-gluteo", name: "Ponte de glúteo", group: "hinge", level: 1, pattern: "pernas", unit: "reps", cues: "Deitado, pés perto do quadril, sobe o quadril apertando o glúteo, segura 1 s em cima." },
  { slug: "ponte-gluteo-unilateral", name: "Ponte de glúteo unilateral", group: "hinge", level: 2, pattern: "pernas", unit: "reps", unilateral: true, cues: "Uma perna estendida no ar, sobe com a outra. Reps por perna." },
  { slug: "hip-thrust-sofa", name: "Elevação de quadril com costas no sofá", group: "hinge", level: 3, pattern: "pernas", unit: "reps", unilateral: true, cues: "Costas apoiadas no sofá, uma perna, amplitude maior." },

  { slug: "panturrilha", name: "Elevação de panturrilha em pé", group: "calf", level: 1, pattern: "pernas", unit: "reps", cues: "Na borda de um degrau, desce o calcanhar e sobe na ponta dos pés, devagar." },
  { slug: "panturrilha-unilateral", name: "Panturrilha unilateral no degrau", group: "calf", level: 2, pattern: "pernas", unit: "reps", unilateral: true, cues: "Uma perna por vez, segurando na parede para equilíbrio." },

  { slug: "wall-sit", name: "Cadeirinha na parede (wall sit)", group: "wallsit", level: 1, pattern: "pernas", unit: "seconds", cues: "Costas na parede, coxas paralelas ao chão, joelhos a 90°." },
  { slug: "wall-sit-unilateral", name: "Cadeirinha com uma perna estendida", group: "wallsit", level: 2, pattern: "pernas", unit: "seconds", cues: "Mesma cadeirinha alternando uma perna estendida no ar." },

  // ---------------- CORE ----------------
  { slug: "dead-bug", name: "Dead bug", group: "core_front", level: 1, pattern: "core", unit: "reps", cues: "Lombar colada no chão, estende braço e perna opostos devagar. Reps por lado." },
  { slug: "prancha", name: "Prancha", group: "core_front", level: 2, pattern: "core", unit: "seconds", cues: "Antebraços no chão, corpo reto, glúteo e abdômen contraídos. Respire." },
  { slug: "hollow-hold", name: "Hollow hold", group: "core_front", level: 3, pattern: "core", unit: "seconds", cues: "Deitado, lombar colada, ombros e pernas levemente fora do chão, corpo em 'banana'." },
  { slug: "hollow-rock", name: "Hollow rock", group: "core_front", level: 4, pattern: "core", unit: "reps", cues: "Na posição de hollow, balance para frente e para trás sem desmanchar." },

  { slug: "elevacao-pernas-dobradas", name: "Elevação de pernas dobradas (deitado)", group: "core_lower", level: 1, pattern: "core", unit: "reps", cues: "Deitado, joelhos dobrados, traga os joelhos ao peito sem tirar a lombar do chão." },
  { slug: "elevacao-pernas", name: "Elevação de pernas estendidas (deitado)", group: "core_lower", level: 2, pattern: "core", unit: "reps", cues: "Pernas retas sobem até 90° e descem devagar, lombar no chão." },
  { slug: "elevacao-pernas-barra", name: "Elevação de joelhos pendurado", group: "core_lower", level: 3, pattern: "core", unit: "reps", equipment: "barra_porta", cues: "Pendurado na barra, traga os joelhos ao peito sem balançar." },

  { slug: "prancha-lateral", name: "Prancha lateral", group: "core_side", level: 1, pattern: "core", unit: "seconds", unilateral: true, cues: "Apoio no antebraço, corpo reto de lado. Tempo por lado." },

  // ---------------- AQUECIMENTO / DESAQUECIMENTO ----------------
  { slug: "polichinelo", name: "Polichinelo", group: "warmup_cardio", level: 1, pattern: "aquecimento", unit: "seconds", cues: "Ritmo leve, só para esquentar." },
  { slug: "rotacao-bracos", name: "Rotação de braços e ombros", group: "warmup_shoulder", level: 1, pattern: "aquecimento", unit: "seconds", cues: "Círculos para frente e para trás, pequenos e depois grandes." },
  { slug: "mobilidade-quadril", name: "Mobilidade de quadril (círculos e afundo com rotação)", group: "warmup_hip", level: 1, pattern: "aquecimento", unit: "seconds", cues: "Movimentos amplos e lentos, sem dor." },
  { slug: "gato-camelo", name: "Gato-camelo", group: "warmup_spine", level: 1, pattern: "aquecimento", unit: "reps", cues: "De quatro apoios, arredonda e arqueia a coluna devagar." },

  { slug: "alongamento-peitoral", name: "Alongamento de peitoral no batente", group: "cooldown_chest", level: 1, pattern: "desaquecimento", unit: "seconds", cues: "Antebraço no batente, gira o tronco para o lado oposto. Por lado." },
  { slug: "alongamento-posterior", name: "Alongamento de posterior de coxa", group: "cooldown_legs", level: 1, pattern: "desaquecimento", unit: "seconds", cues: "Sentado, pernas estendidas, inclina o tronco à frente sem forçar." },
  { slug: "alongamento-quadriceps", name: "Alongamento de quadríceps em pé", group: "cooldown_quad", level: 1, pattern: "desaquecimento", unit: "seconds", cues: "Segura o pé atrás, joelhos juntos. Por lado." },
  { slug: "respiracao", name: "Respiração lenta deitado", group: "cooldown_breath", level: 1, pattern: "desaquecimento", unit: "seconds", cues: "4 s inspirando, 6 s soltando. Baixa a frequência cardíaca." },
];

export const EXERCISE_BY_SLUG: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.slug, e]));

/** Escada de um grupo, filtrando pelo equipamento disponível, em ordem de nível. */
export function ladder(group: string, equipment: Equipment[] = []): Exercise[] {
  return EXERCISES.filter((e) => e.group === group && (!e.equipment || equipment.includes(e.equipment))).sort((a, b) => a.level - b.level);
}

export const GROUP_LABEL: Record<string, string> = {
  push: "Empurrar",
  row: "Puxar · remada",
  rear: "Puxar · posterior de ombro",
  squat: "Pernas · agachamento",
  lunge: "Pernas · unilateral",
  hinge: "Pernas · glúteo",
  calf: "Pernas · panturrilha",
  wallsit: "Pernas · isometria",
  core_front: "Core",
  core_lower: "Core · inferior",
  core_side: "Core · lateral",
};
