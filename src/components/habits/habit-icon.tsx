import { Apple, Bed, BookOpen, Check, Droplets, Dumbbell, GlassWater, Heart, type LucideIcon, Moon, Music, Pencil, Smile, Sparkles, Sun, Timer } from "lucide-react";

export const HABIT_ICONS: Record<string, LucideIcon> = {
  check: Check,
  smile: Smile,
  bed: Bed,
  dumbbell: Dumbbell,
  "book-open": BookOpen,
  moon: Moon,
  droplets: Droplets,
  apple: Apple,
  "glass-water": GlassWater,
  sun: Sun,
  heart: Heart,
  music: Music,
  pencil: Pencil,
  timer: Timer,
  sparkles: Sparkles,
};

export function HabitIcon({ name, className }: { name: string; className?: string }) {
  const Icon = HABIT_ICONS[name] ?? Check;
  return <Icon aria-hidden className={className} />;
}
