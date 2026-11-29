// Sistema de XP, ligas e corações — separado do DuolingoBar p/ react-refresh
import { Trophy, Crown, Shield, Medal, Award } from "lucide-react";

// ─── XP Level System ───
export const XP_LEVELS = [
  { level: 1, name: "Iniciante", minXP: 0, icon: "🌱" },
  { level: 2, name: "Explorador", minXP: 100, icon: "🧭" },
  { level: 3, name: "Aprendiz", minXP: 300, icon: "📖" },
  { level: 4, name: "Descobridor", minXP: 600, icon: "🔍" },
  { level: 5, name: "Construtor", minXP: 1000, icon: "🏗️" },
  { level: 6, name: "Cientista", minXP: 1600, icon: "🔬" },
  { level: 7, name: "Mestre", minXP: 2500, icon: "🎓" },
  { level: 8, name: "Sábio", minXP: 3800, icon: "🦉" },
  { level: 9, name: "Lenda", minXP: 5500, icon: "⚡" },
  { level: 10, name: "Supremo", minXP: 8000, icon: "👑" },
] as const;

export function getXPLevel(xp: number): (typeof XP_LEVELS)[number] {
  let lvl: (typeof XP_LEVELS)[number] = XP_LEVELS[0];
  for (const l of XP_LEVELS) {
    if (xp >= l.minXP) lvl = l;
    else break;
  }
  return lvl;
}

export function getNextXPLevel(xp: number) {
  const current = getXPLevel(xp);
  const idx = XP_LEVELS.indexOf(current);
  return idx < XP_LEVELS.length - 1 ? XP_LEVELS[idx + 1] : null;
}

export function getXPProgress(xp: number) {
  const current = getXPLevel(xp);
  const next = getNextXPLevel(xp);
  if (!next) return 1;
  const range = next.minXP - current.minXP;
  const progress = xp - current.minXP;
  return Math.min(1, progress / range);
}

// ─── League Badges ───
export const LEAGUES = [
  { tier: "bronze", name: "Liga Bronze", minXP: 0, colorVar: "--leagues-bronze", icon: Shield },
  { tier: "prata", name: "Liga Prata", minXP: 300, colorVar: "--leagues-prata", icon: Medal },
  { tier: "ouro", name: "Liga Ouro", minXP: 1000, colorVar: "--leagues-ouro", icon: Award },
  {
    tier: "diamante",
    name: "Liga Diamante",
    minXP: 2500,
    colorVar: "--leagues-diamante",
    icon: Crown,
  },
  { tier: "lenda", name: "Liga Lenda", minXP: 5500, colorVar: "--leagues-lenda", icon: Trophy },
] as const;

export type LeagueTier = (typeof LEAGUES)[number]["tier"];

export function getLeague(xp: number): (typeof LEAGUES)[number] {
  let league: (typeof LEAGUES)[number] = LEAGUES[0];
  for (const l of LEAGUES) {
    if (xp >= l.minXP) league = l;
    else break;
  }
  return league;
}

// ─── Hearts Refill Timer ───
export const HEART_REFILL_MS = 30 * 60 * 1000; // 30 min per heart
export const MAX_HEARTS = 5;

export function getHeartsRefillInfo(hearts: number, lastPlayed: string) {
  if (hearts >= MAX_HEARTS) return { nextRefillMs: 0, heartsToMax: 0 };
  const now = Date.now();
  const last = lastPlayed ? new Date(lastPlayed).getTime() : now;
  const elapsed = now - last;
  const heartsToMax = MAX_HEARTS - hearts;
  const nextRefillMs = Math.max(0, HEART_REFILL_MS - (elapsed % HEART_REFILL_MS));
  return { nextRefillMs, heartsToMax };
}
