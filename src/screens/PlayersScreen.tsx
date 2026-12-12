import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconChevron, IconEdit, IconPlus } from '../components/icons';
import { pairName, useCoachData } from '../data/CoachData';
import { createPair, createPlayer, renamePlayer } from '../data/mutations';
import { initials, pairActivity, playerActivity, type Activity } from '../domain/library';
import type { Player } from '../domain/types';

const SIDE_LABEL = { derecha: 'Derecha', reves: 'Revés' } as const;
const SIDE_COLOR = { derecha: 'bg-sky-700', reves: 'bg-violet-700' } as const;

function activityText(a: Activity): string {
  if (a.count === 0 || a.lastDate === null) return 'Sin partidos';
  const last = new Date(a.lastDate).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return `${a.count} ${a.count === 1 ? 'partido' : 'partidos'} · último ${last}`;
}

function Avatar({ player, className = '' }: { player: Player | undefined; className?: string }) {
  const color = player?.side ? SIDE_COLOR[player.side] : 'bg-slate-600';
  return (
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${color} ${className}`}
    >
      {initials(player?.name ?? '?')}
    </span>
  );
}

export default function PlayersScreen() {
  const { uid, players, pairs, matches, loading } = useCoachData();
  const [addingPlayer, setAddingPlayer] = useState(false);
  const [addingPair, setAddingPair] = useState(false);
  const [name, setName] = useState('');
  const [side, setSide] = useState<Player['side']>(null);
  const [a, setA] = useState('');
  const [b, setB] = useState('');

  const addPlayer = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    createPlayer(uid, trimmed, side);
    setName('');
    setSide(null);
    setAddingPlayer(false);
  };

  const rename = (p: Player) => {
    const next = window.prompt('Nombre del jugador', p.name)?.trim();
    if (next && next !== p.name) renamePlayer(uid, p.id, next);
  };

  const pairExists = pairs.some((p) => p.playerIds.includes(a) && p.playerIds.includes(b));
  const canPair = a !== '' && b !== '' && a !== b && !pairExists;

  const addPair = () => {
    if (!canPair) return;
    createPair(uid, a, b);
    setA('');
    setB('');
    setAddingPair(false);
  };

  const byId = (id: string) => players.find((p) => p.id === id);

  return (
    <div className="mx-auto max-w-xl">
      <header className="sticky top-0 z-10 bg-[#0b0f14]/95 px-4 pt-4 pb-3 backdrop-blur">
        <h1 className="text-2xl font-bold">Jugadores</h1>
        {!loading && (
          <p className="text-sm text-slate-400">
            {players.length} {players.length === 1 ? 'jugador' : 'jugadores'} · {pairs.length}{' '}
            {pairs.length === 1 ? 'pareja' : 'parejas'}
          </p>
        )}
      </header>

      <div className="space-y-8 px-4 pt-2 pb-6">
        {loading && <p className="text-slate-400">Cargando…</p>}

        <section className="space-y-2">
          <SectionHeader
            title="Jugadores"
            action="Añadir"
            open={addingPlayer}
            onToggle={() => setAddingPlayer((v) => !v)}
          />

          {addingPlayer && (
            <div className="space-y-2 rounded-2xl bg-slate-800/80 p-3">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                placeholder="Nombre del jugador"
                className="w-full rounded-lg bg-slate-900 p-3"
              />
              <div className="flex gap-2">
                {([null, 'derecha', 'reves'] as const).map((s) => (
                  <button
                    key={s ?? 'none'}
                    onClick={() => setSide(s)}
                    className={`min-h-11 flex-1 rounded-lg text-sm font-bold ${side === s ? 'bg-blue-600' : 'bg-slate-900'}`}
                  >
                    {s ? SIDE_LABEL[s] : 'Sin lado'}
                  </button>
                ))}
              </div>
              <button
                onClick={addPlayer}
                disabled={!name.trim()}
                className="min-h-11 w-full rounded-lg bg-blue-600 font-bold disabled:opacity-40"
              >
                Guardar jugador
              </button>
            </div>
          )}

          {!loading && players.length === 0 && !addingPlayer && (
            <p className="rounded-2xl border border-dashed border-slate-700 p-5 text-center text-slate-400">
              Añade a los jugadores que entrenas.
            </p>
          )}

          <ul className="divide-y divide-slate-700/60 overflow-hidden rounded-2xl bg-slate-800/80">
            {players.map((p) => (
              <li key={p.id} className="flex items-center">
                <Link to={`/?jugador=${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3 active:bg-slate-700/60">
                  <Avatar player={p} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{p.name}</p>
                    <p className="truncate text-sm text-slate-400">
                      {p.side ? `${SIDE_LABEL[p.side]} · ` : ''}
                      {activityText(playerActivity(matches, p.id))}
                    </p>
                  </div>
                  <IconChevron className="h-5 w-5 shrink-0 text-slate-500" />
                </Link>
                <button
                  onClick={() => rename(p)}
                  aria-label={`Cambiar el nombre de ${p.name}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center text-slate-400 active:text-white"
                >
                  <IconEdit className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <SectionHeader
            title="Parejas"
            action="Nueva"
            open={addingPair}
            disabled={players.length < 2}
            onToggle={() => setAddingPair((v) => !v)}
          />

          {addingPair && (
            <div className="space-y-2 rounded-2xl bg-slate-800/80 p-3">
              <div className="flex gap-2">
                <select value={a} onChange={(e) => setA(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-slate-900 p-3">
                  <option value="">Jugador 1</option>
                  {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select value={b} onChange={(e) => setB(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-slate-900 p-3">
                  <option value="">Jugador 2</option>
                  {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              {pairExists && <p className="text-sm text-amber-300">Esa pareja ya existe.</p>}
              <button
                onClick={addPair}
                disabled={!canPair}
                className="min-h-11 w-full rounded-lg bg-blue-600 font-bold disabled:opacity-40"
              >
                Crear pareja
              </button>
            </div>
          )}

          {!loading && pairs.length === 0 && !addingPair && (
            <p className="rounded-2xl border border-dashed border-slate-700 p-5 text-center text-slate-400">
              {players.length < 2
                ? 'Cuando tengas dos jugadores podrás formar una pareja.'
                : 'Forma una pareja para empezar a registrar partidos.'}
            </p>
          )}

          <ul className="divide-y divide-slate-700/60 overflow-hidden rounded-2xl bg-slate-800/80">
            {pairs.map((p) => (
              <li key={p.id}>
                <Link to={`/?pareja=${p.id}`} className="flex items-center gap-3 p-3 active:bg-slate-700/60">
                  <span className="flex shrink-0">
                    <Avatar player={byId(p.playerIds[0])} className="ring-2 ring-slate-800" />
                    <Avatar player={byId(p.playerIds[1])} className="-ml-3 ring-2 ring-slate-800" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{pairName(players, p.playerIds)}</p>
                    <p className="truncate text-sm text-slate-400">{activityText(pairActivity(matches, p.id))}</p>
                  </div>
                  <IconChevron className="h-5 w-5 shrink-0 text-slate-500" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function SectionHeader(props: {
  title: string;
  action: string;
  open: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-bold tracking-wide text-slate-400 uppercase">{props.title}</h2>
      <button
        onClick={props.onToggle}
        disabled={props.disabled}
        className="flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-bold text-blue-400 disabled:opacity-40"
      >
        {props.open ? (
          'Cancelar'
        ) : (
          <>
            <IconPlus className="h-4 w-4" />
            {props.action}
          </>
        )}
      </button>
    </div>
  );
}
