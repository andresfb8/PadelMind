import { describe, expect, it } from 'vitest';
import { groupByMonth, initials, matchesFilter, normalize, pairActivity, playerActivity, type LibraryFilter } from './library';
import type { Match, Player } from './types';

const players: Player[] = [
  { id: 'a', name: 'Rubén García', side: 'derecha', createdAt: 0 },
  { id: 'b', name: 'Lucía', side: 'reves', createdAt: 0 },
  { id: 'c', name: 'Marta', side: null, createdAt: 0 },
];

function match(id: string, over: Partial<Match> = {}): Match {
  return {
    id,
    date: new Date(2026, 11, 10).getTime(),
    pairId: 'p1',
    playerIds: ['a', 'b'],
    leftPlayerId: 'b',
    opponentsName: 'Los Tigres',
    format: { deuce: 'punto_de_oro', finalSet: 'set_completo' },
    firstServer: 'us',
    mode: 'directo',
    status: 'completed',
    createdAt: 0,
    ...over,
  };
}

const all: LibraryFilter = { text: '', status: 'todos', playerId: null, pairId: null };

describe('normalize', () => {
  it('quita tildes y mayúsculas', () => expect(normalize('  Rubén ')).toBe('ruben'));
});

describe('matchesFilter', () => {
  it('sin filtros, todo pasa', () => expect(matchesFilter(match('1'), players, all)).toBe(true));

  it('busca por jugador sin tildes y por rivales', () => {
    expect(matchesFilter(match('1'), players, { ...all, text: 'ruben' })).toBe(true);
    expect(matchesFilter(match('1'), players, { ...all, text: 'tigres' })).toBe(true);
    expect(matchesFilter(match('1'), players, { ...all, text: 'lucia tigres' })).toBe(true);
    expect(matchesFilter(match('1'), players, { ...all, text: 'marta' })).toBe(false);
  });

  it('filtra por estado', () => {
    expect(matchesFilter(match('1'), players, { ...all, status: 'en_curso' })).toBe(false);
    expect(matchesFilter(match('1', { status: 'in_progress' }), players, { ...all, status: 'en_curso' })).toBe(true);
    expect(matchesFilter(match('1'), players, { ...all, status: 'terminados' })).toBe(true);
  });

  it('filtra por jugador y por pareja', () => {
    expect(matchesFilter(match('1'), players, { ...all, playerId: 'a' })).toBe(true);
    expect(matchesFilter(match('1'), players, { ...all, playerId: 'c' })).toBe(false);
    expect(matchesFilter(match('1'), players, { ...all, pairId: 'p2' })).toBe(false);
  });
});

describe('groupByMonth', () => {
  it('agrupa conservando el orden', () => {
    const groups = groupByMonth([
      match('1', { date: new Date(2026, 11, 20).getTime() }),
      match('2', { date: new Date(2026, 11, 2).getTime() }),
      match('3', { date: new Date(2026, 10, 15).getTime() }),
    ]);
    expect(groups.map((g) => g.key)).toEqual(['2026-12', '2026-11']);
    expect(groups[0].matches.map((m) => m.id)).toEqual(['1', '2']);
    expect(groups[0].label).toMatch(/^Diciembre/);
  });
});

describe('actividad', () => {
  const ms = [
    match('1', { date: 100 }),
    match('2', { date: 300, playerIds: ['a', 'c'], pairId: 'p2' }),
  ];
  it('cuenta partidos y último día por jugador', () => {
    expect(playerActivity(ms, 'a')).toEqual({ count: 2, lastDate: 300 });
    expect(playerActivity(ms, 'b')).toEqual({ count: 1, lastDate: 100 });
    expect(playerActivity(ms, 'x')).toEqual({ count: 0, lastDate: null });
  });
  it('cuenta por pareja', () => expect(pairActivity(ms, 'p2')).toEqual({ count: 1, lastDate: 300 }));
});

describe('initials', () => {
  it('usa dos letras', () => {
    expect(initials('Rubén García')).toBe('RG');
    expect(initials('Lucía')).toBe('LU');
    expect(initials('  ')).toBe('?');
  });
});
