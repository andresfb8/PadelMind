// Lógica de la biblioteca de partidos: filtros, búsqueda, agrupación por mes y recuentos.
import type { Match, Player } from './types';

export type StatusFilter = 'todos' | 'en_curso' | 'terminados';

export type LibraryFilter = {
  text: string;
  status: StatusFilter;
  playerId: string | null;
  pairId: string | null;
};

// Minúsculas y sin tildes, para que "Ruben" encuentre "Rubén".
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function matchesFilter(m: Match, players: Player[], f: LibraryFilter): boolean {
  if (f.status === 'en_curso' && m.status !== 'in_progress') return false;
  if (f.status === 'terminados' && m.status !== 'completed') return false;
  if (f.playerId && !m.playerIds.includes(f.playerId)) return false;
  if (f.pairId && m.pairId !== f.pairId) return false;
  const q = normalize(f.text);
  if (!q) return true;
  const names = m.playerIds.map((id) => players.find((p) => p.id === id)?.name ?? '');
  const haystack = normalize([...names, m.opponentsName].join(' '));
  return q.split(/\s+/).every((word) => haystack.includes(word));
}

export type MonthGroup = { key: string; label: string; matches: Match[] };

// Agrupa por mes respetando el orden recibido (la lista llega de más reciente a más antiguo).
export function groupByMonth(matches: Match[]): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const m of matches) {
    const d = new Date(m.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      const label = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      group = { key, label: label.charAt(0).toUpperCase() + label.slice(1), matches: [] };
      groups.push(group);
    }
    group.matches.push(m);
  }
  return groups;
}

export type Activity = { count: number; lastDate: number | null };

function activity(matches: Match[]): Activity {
  return {
    count: matches.length,
    lastDate: matches.length === 0 ? null : Math.max(...matches.map((m) => m.date)),
  };
}

export function playerActivity(matches: Match[], playerId: string): Activity {
  return activity(matches.filter((m) => m.playerIds.includes(playerId)));
}

export function pairActivity(matches: Match[], pairId: string): Activity {
  return activity(matches.filter((m) => m.pairId === pairId));
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
