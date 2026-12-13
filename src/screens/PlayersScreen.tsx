import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, PairAvatars } from '../components/Brand';
import { IconChevron, IconEdit, IconPlus } from '../components/icons';
import { pairName, useCoachData } from '../data/CoachData';
import { createPair, createPlayer, renamePlayer } from '../data/mutations';
import { pairActivity, playerActivity, type Activity } from '../domain/library';
import type { Player } from '../domain/types';

const SIDE_LABEL = { derecha: 'Derecha', reves: 'Revés' } as const;

function activityText(a: Activity): string {
  if (a.count === 0 || a.lastDate === null) return 'Sin partidos';
  const last = new Date(a.lastDate).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return `${a.count} ${a.count === 1 ? 'partido' : 'partidos'} · último ${last}`;
}

const FIELD = 'w-full rounded-xl border border-line bg-card p-3 text-[15px]';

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
      <div className="px-4 pt-14">
        <h1 className="text-[28px] leading-tight font-semibold">Jugadores</h1>
        {!loading && (
          <p className="mt-0.5 text-sm text-soft tabular-nums">
            {players.length} {players.length === 1 ? 'jugador' : 'jugadores'} · {pairs.length}{' '}
            {pairs.length === 1 ? 'pareja' : 'parejas'}
          </p>
        )}
      </div>

      <div className="space-y-8 px-4 pt-5 pb-8">
        {loading && <p className="text-muted">Cargando…</p>}

        <section className="space-y-2">
          <SectionHeader title="Jugadores" action="Añadir" open={addingPlayer} onToggle={() => setAddingPlayer((v) => !v)} />

          {addingPlayer && (
            <div className="space-y-3 rounded-2xl border border-line bg-card p-4 shadow-card">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                placeholder="Nombre del jugador"
                className={FIELD}
              />
              <div className="flex rounded-xl bg-sunken p-1">
                {([null, 'derecha', 'reves'] as const).map((s) => (
                  <button
                    key={s ?? 'none'}
                    onClick={() => setSide(s)}
                    className={`min-h-10 flex-1 rounded-lg text-sm font-medium transition-colors ${
                      side === s ? 'bg-card text-ink shadow-card' : 'text-soft'
                    }`}
                  >
                    {s ? SIDE_LABEL[s] : 'Sin lado'}
                  </button>
                ))}
              </div>
              <button
                onClick={addPlayer}
                disabled={!name.trim()}
                className="min-h-12 w-full rounded-xl bg-brand font-medium text-white transition-colors active:bg-brand-strong disabled:opacity-40"
              >
                Guardar jugador
              </button>
            </div>
          )}

          {!loading && players.length === 0 && !addingPlayer && (
            <p className="rounded-2xl border border-dashed border-line bg-card p-5 text-center text-soft">
              Añade a los jugadores que entrenas
            </p>
          )}

          {players.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-card">
              {players.map((p) => (
                <li key={p.id} className="flex items-center">
                  <Link to={`/?jugador=${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3 transition-colors active:bg-sunken">
                    <Avatar player={p} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium">{p.name}</p>
                      <p className="truncate text-[13px] text-soft">
                        {p.side ? `${SIDE_LABEL[p.side]} · ` : ''}
                        {activityText(playerActivity(matches, p.id))}
                      </p>
                    </div>
                    <IconChevron className="h-[18px] w-[18px] shrink-0 text-muted" />
                  </Link>
                  <button
                    onClick={() => rename(p)}
                    aria-label={`Cambiar el nombre de ${p.name}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center border-l border-line text-muted transition-colors active:text-ink"
                  >
                    <IconEdit className="h-[18px] w-[18px]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {players.length > 0 && (
            <p className="flex items-center gap-3 px-1 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand" /> Derecha</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-board" /> Revés</span>
            </p>
          )}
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
            <div className="space-y-3 rounded-2xl border border-line bg-card p-4 shadow-card">
              <div className="flex gap-2">
                <select value={a} onChange={(e) => setA(e.target.value)} className={`min-w-0 flex-1 ${FIELD}`}>
                  <option value="">Jugador 1</option>
                  {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select value={b} onChange={(e) => setB(e.target.value)} className={`min-w-0 flex-1 ${FIELD}`}>
                  <option value="">Jugador 2</option>
                  {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              {pairExists && <p className="text-sm text-warn">Esa pareja ya existe</p>}
              <button
                onClick={addPair}
                disabled={!canPair}
                className="min-h-12 w-full rounded-xl bg-brand font-medium text-white transition-colors active:bg-brand-strong disabled:opacity-40"
              >
                Crear pareja
              </button>
            </div>
          )}

          {!loading && pairs.length === 0 && !addingPair && (
            <p className="rounded-2xl border border-dashed border-line bg-card p-5 text-center text-soft">
              {players.length < 2
                ? 'Cuando tengas dos jugadores podrás formar una pareja'
                : 'Forma una pareja para empezar a registrar partidos'}
            </p>
          )}

          {pairs.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-card">
              {pairs.map((p) => (
                <li key={p.id}>
                  <Link to={`/?pareja=${p.id}`} className="flex items-center gap-3 p-3 transition-colors active:bg-sunken">
                    <PairAvatars a={byId(p.playerIds[0])} b={byId(p.playerIds[1])} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium">{pairName(players, p.playerIds)}</p>
                      <p className="truncate text-[13px] text-soft">{activityText(pairActivity(matches, p.id))}</p>
                    </div>
                    <IconChevron className="h-[18px] w-[18px] shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function SectionHeader(props: { title: string; action: string; open: boolean; disabled?: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-[13px] font-medium text-soft">{props.title}</h2>
      <button
        onClick={props.onToggle}
        disabled={props.disabled}
        className="-mr-3 flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-medium text-brand disabled:opacity-40"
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
