import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { IconClose, IconLogout, IconPlus, IconReport, IconReview, IconSearch, IconVideo } from '../components/icons';
import { signOutUser } from '../data/auth';
import { pairName, playerName, useCoachData } from '../data/CoachData';
import { groupByMonth, matchesFilter, type LibraryFilter, type StatusFilter } from '../domain/library';
import type { Match, Player } from '../domain/types';

function confirmSignOut() {
  if (!navigator.onLine) {
    window.alert('Sin conexión no se puede volver a entrar. Cierra sesión cuando tengas red.');
    return;
  }
  if (window.confirm('¿Cerrar sesión?')) void signOutUser();
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'en_curso', label: 'En curso' },
  { value: 'terminados', label: 'Terminados' },
];

function parseStatus(v: string | null): StatusFilter {
  return v === 'en_curso' || v === 'terminados' ? v : 'todos';
}

export default function HomeScreen() {
  const { matches, players, pairs, loading } = useCoachData();
  const [params, setParams] = useSearchParams();
  const text = params.get('q') ?? '';
  const status = parseStatus(params.get('estado'));
  const playerId = params.get('jugador');
  const pairId = params.get('pareja');

  // Los filtros viven en la URL: el botón atrás los respeta y Jugadores puede enlazar aquí.
  const setParam = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };
  const setText = (v: string) => setParam({ q: v || null });

  const visible = useMemo(() => {
    const filter: LibraryFilter = { text, status, playerId, pairId };
    return matches.filter((m) => matchesFilter(m, players, filter));
  }, [matches, players, text, status, playerId, pairId]);
  const inProgress = visible.filter((m) => m.status === 'in_progress');
  const completedGroups = groupByMonth(visible.filter((m) => m.status === 'completed'));

  const whoValue = playerId ? `j:${playerId}` : pairId ? `p:${pairId}` : '';
  const chooseWho = (v: string) => {
    if (v.startsWith('j:')) setParam({ jugador: v.slice(2), pareja: null });
    else if (v.startsWith('p:')) setParam({ pareja: v.slice(2), jugador: null });
    else setParam({ jugador: null, pareja: null });
  };

  const hasFilters = text.trim() !== '' || status !== 'todos' || playerId !== null || pairId !== null;
  const clearFilters = () => {
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <div className="mx-auto max-w-xl">
      <header className="sticky top-0 z-10 space-y-3 bg-[#0b0f14]/95 px-4 pt-4 pb-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">Partidos</h1>
            {!loading && (
              <p className="text-sm text-slate-400">
                {matches.length} {matches.length === 1 ? 'partido' : 'partidos'}
              </p>
            )}
          </div>
          <button
            onClick={confirmSignOut}
            aria-label="Cerrar sesión"
            className="flex h-11 w-11 items-center justify-center rounded-full text-slate-400 active:bg-slate-800"
          >
            <IconLogout className="h-5 w-5" />
          </button>
          <Link
            to="/nuevo"
            className="flex h-11 items-center gap-1 rounded-full bg-blue-600 pr-4 pl-3 font-bold active:bg-blue-700"
          >
            <IconPlus className="h-5 w-5" />
            Nuevo
          </Link>
        </div>

        {matches.length > 0 && (
          <>
            <label className="flex items-center gap-2 rounded-xl bg-slate-900 px-3">
              <IconSearch className="h-5 w-5 shrink-0 text-slate-500" />
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Buscar jugador o rivales"
                className="min-w-0 flex-1 bg-transparent py-3 outline-none placeholder:text-slate-500"
              />
              {text && (
                <button onClick={() => setText('')} aria-label="Borrar búsqueda" className="-mr-2 p-2 text-slate-400">
                  <IconClose className="h-5 w-5" />
                </button>
              )}
            </label>

            <div className="flex rounded-xl bg-slate-900 p-1">
              {STATUS_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setParam({ estado: o.value === 'todos' ? null : o.value })}
                  className={`min-h-10 flex-1 rounded-lg text-sm font-bold ${
                    status === o.value ? 'bg-slate-700 text-white' : 'text-slate-400'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <select
              value={whoValue}
              onChange={(e) => chooseWho(e.target.value)}
              className={`w-full rounded-xl p-3 text-sm ${whoValue ? 'bg-blue-950 text-blue-200' : 'bg-slate-900 text-slate-300'}`}
            >
              <option value="">Todos los jugadores y parejas</option>
              {pairs.length > 0 && (
                <optgroup label="Parejas">
                  {pairs.map((p) => (
                    <option key={p.id} value={`p:${p.id}`}>{pairName(players, p.playerIds)}</option>
                  ))}
                </optgroup>
              )}
              {players.length > 0 && (
                <optgroup label="Jugadores">
                  {players.map((p) => (
                    <option key={p.id} value={`j:${p.id}`}>{p.name}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </>
        )}
      </header>

      <div className="space-y-6 px-4 pt-2 pb-6">
        {loading && <p className="text-slate-400">Cargando…</p>}

        {!loading && matches.length === 0 && <EmptyLibrary hasPairs={pairs.length > 0} />}

        {!loading && matches.length > 0 && visible.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center">
            <p className="text-slate-300">Ningún partido coincide con estos filtros.</p>
            {hasFilters && (
              <button onClick={clearFilters} className="mt-3 rounded-full bg-slate-800 px-4 py-2 text-sm font-bold">
                Quitar filtros
              </button>
            )}
          </div>
        )}

        {inProgress.length > 0 && (
          <section className="space-y-2">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-wide text-amber-300 uppercase">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              En curso
            </h2>
            {inProgress.map((m) => (
              <MatchCard key={m.id} match={m} players={players} />
            ))}
          </section>
        )}

        {completedGroups.map((g) => (
          <section key={g.key} className="space-y-2">
            <h2 className="text-sm font-bold tracking-wide text-slate-400 uppercase">
              {g.label} <span className="font-normal text-slate-500">· {g.matches.length}</span>
            </h2>
            {g.matches.map((m) => (
              <MatchCard key={m.id} match={m} players={players} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

function EmptyLibrary({ hasPairs }: { hasPairs: boolean }) {
  return (
    <div className="space-y-3 rounded-2xl border border-dashed border-slate-700 p-6 text-center">
      <p className="text-lg font-bold">Todavía no hay partidos</p>
      {hasPairs ? (
        <>
          <p className="text-slate-400">Registra el primero en directo o desde un vídeo.</p>
          <Link to="/nuevo" className="inline-block rounded-full bg-blue-600 px-5 py-3 font-bold">
            Nuevo partido
          </Link>
        </>
      ) : (
        <>
          <p className="text-slate-400">Para empezar, crea tus jugadores y forma una pareja.</p>
          <Link to="/jugadores" className="inline-block rounded-full bg-blue-600 px-5 py-3 font-bold">
            Ir a Jugadores
          </Link>
        </>
      )}
    </div>
  );
}

function MatchCard({ match: m, players }: { match: Match; players: Player[] }) {
  const live = m.status === 'in_progress';
  const date = new Date(m.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  // Tocar la tarjeta lleva a lo más útil: seguir registrando si está en curso, el informe si ya terminó.
  const main = live ? `/partido/${m.id}` : `/partido/${m.id}/informe`;

  return (
    <article className={`overflow-hidden rounded-2xl bg-slate-800/80 ${live ? 'ring-1 ring-amber-400/40' : ''}`}>
      <Link to={main} className="block p-4 active:bg-slate-700/60">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold">
              {playerName(players, m.playerIds[0])} <span className="text-slate-500">/</span>{' '}
              {playerName(players, m.playerIds[1])}
            </p>
            <p className="truncate text-sm text-slate-300">
              <span className="text-slate-500">vs</span> {m.opponentsName}
            </p>
          </div>
          {live ? (
            <span className="shrink-0 rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-bold text-amber-300">
              Continuar
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-green-500/15 px-2.5 py-1 text-xs font-bold text-green-300">
              Terminado
            </span>
          )}
        </div>
        <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
          <span className="capitalize">{date}</span>
          {m.mode === 'video' && (
            <span className="flex items-center gap-1 rounded bg-slate-700 px-1.5 py-0.5 text-slate-300">
              <IconVideo className="h-3.5 w-3.5" />
              Vídeo
            </span>
          )}
        </p>
      </Link>
      <div className="flex border-t border-slate-700/60 text-sm font-bold text-slate-300">
        <Link
          to={`/partido/${m.id}/informe`}
          className="flex min-h-11 flex-1 items-center justify-center gap-1.5 active:bg-slate-700/60"
        >
          <IconReport className="h-4 w-4" />
          Informe
        </Link>
        <Link
          to={`/partido/${m.id}/revision`}
          className="flex min-h-11 flex-1 items-center justify-center gap-1.5 border-l border-slate-700/60 active:bg-slate-700/60"
        >
          <IconReview className="h-4 w-4" />
          Revisión
        </Link>
      </div>
    </article>
  );
}
