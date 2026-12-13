import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BallMark } from '../components/Brand';
import { IconChevron, IconClose, IconLogout, IconPlus, IconReport, IconReview, IconSearch, IconVideo } from '../components/icons';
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

function isThisMonth(ms: number): boolean {
  const d = new Date(ms);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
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
  const clearFilters = () => setParams(new URLSearchParams(), { replace: true });

  const stats = [
    { label: 'Partidos', value: matches.length },
    { label: 'Este mes', value: matches.filter((m) => isThisMonth(m.date)).length },
    { label: 'En curso', value: matches.filter((m) => m.status === 'in_progress').length },
  ];

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-center gap-2 px-4 pt-3">
        <BallMark className="h-6 w-6" />
        <span className="flex-1 text-[15px] font-semibold tracking-tight">PadelMind</span>
        <button
          onClick={confirmSignOut}
          aria-label="Cerrar sesión"
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors active:bg-sunken"
        >
          <IconLogout className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-end justify-between gap-3 px-4 pt-2">
        <h1 className="text-[28px] leading-tight font-semibold">Partidos</h1>
        <Link
          to="/nuevo"
          className="flex h-11 items-center gap-1.5 rounded-full bg-brand pr-4 pl-3 text-[15px] font-medium text-white shadow-card transition-colors active:bg-brand-strong"
        >
          <IconPlus className="h-5 w-5" />
          Nuevo partido
        </Link>
      </div>

      {!loading && matches.length > 0 && (
        <dl className="mx-4 mt-4 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-card shadow-card">
          {stats.map((s) => (
            <div key={s.label} className="px-4 py-3">
              <dt className="text-xs text-muted">{s.label}</dt>
              <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {matches.length > 0 && (
        <div className="sticky top-0 z-10 space-y-2 bg-canvas/95 px-4 pt-4 pb-3 backdrop-blur">
          <label className="flex items-center gap-2 rounded-xl border border-line bg-card px-3">
            <IconSearch className="h-[18px] w-[18px] shrink-0 text-muted" />
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Buscar jugador o rivales"
              className="min-w-0 flex-1 bg-transparent py-3 text-[15px] outline-none placeholder:text-muted"
            />
            {text && (
              <button onClick={() => setText('')} aria-label="Borrar búsqueda" className="-mr-2 p-2 text-muted">
                <IconClose className="h-5 w-5" />
              </button>
            )}
          </label>

          <div className="flex gap-2">
            <div className="flex flex-1 rounded-xl bg-sunken p-1">
              {STATUS_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setParam({ estado: o.value === 'todos' ? null : o.value })}
                  className={`min-h-9 flex-1 rounded-lg text-[13px] font-medium transition-colors ${
                    status === o.value ? 'bg-card text-ink shadow-card' : 'text-soft'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <select
            value={whoValue}
            onChange={(e) => chooseWho(e.target.value)}
            className={`w-full rounded-xl border p-3 text-sm ${
              whoValue ? 'border-brand/30 bg-brand-soft text-brand-strong' : 'border-line bg-card text-soft'
            }`}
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
        </div>
      )}

      <div className="space-y-6 px-4 pt-2 pb-8">
        {loading && <p className="pt-6 text-muted">Cargando…</p>}

        {!loading && matches.length === 0 && <EmptyLibrary hasPairs={pairs.length > 0} />}

        {!loading && matches.length > 0 && visible.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line bg-card p-6 text-center">
            <p className="text-soft">Ningún partido coincide con estos filtros</p>
            {hasFilters && (
              <button onClick={clearFilters} className="mt-3 h-10 rounded-full bg-sunken px-4 text-sm font-medium">
                Quitar filtros
              </button>
            )}
          </div>
        )}

        {inProgress.length > 0 && (
          <section className="space-y-2">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-soft">
              <span className="h-2 w-2 rounded-full bg-ball ring-2 ring-ball/30" />
              En curso
            </h2>
            {inProgress.map((m) => (
              <LiveCard key={m.id} match={m} players={players} />
            ))}
          </section>
        )}

        {completedGroups.map((g) => (
          <section key={g.key} className="space-y-2">
            <h2 className="text-[13px] font-medium text-soft">
              {g.label} <span className="text-muted tabular-nums">· {g.matches.length}</span>
            </h2>
            <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-card">
              {g.matches.map((m) => (
                <MatchRow key={m.id} match={m} players={players} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function EmptyLibrary({ hasPairs }: { hasPairs: boolean }) {
  return (
    <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-line bg-card px-6 py-10 text-center shadow-card">
      <BallMark className="h-12 w-12" />
      <p className="text-lg font-semibold">Todavía no hay partidos</p>
      {hasPairs ? (
        <>
          <p className="text-soft">Registra el primero en directo o desde un vídeo</p>
          <Link to="/nuevo" className="mt-1 rounded-full bg-brand px-5 py-3 font-medium text-white">
            Nuevo partido
          </Link>
        </>
      ) : (
        <>
          <p className="text-soft">Para empezar, crea tus jugadores y forma una pareja</p>
          <Link to="/jugadores" className="mt-1 rounded-full bg-brand px-5 py-3 font-medium text-white">
            Ir a Jugadores
          </Link>
        </>
      )}
    </div>
  );
}

function DateTile({ ms, tone = 'card' }: { ms: number; tone?: 'card' | 'board' }) {
  const d = new Date(ms);
  const month = d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '');
  const cls = tone === 'board' ? 'bg-white/10 text-white' : 'bg-sunken text-ink';
  return (
    <span className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${cls}`}>
      <span className="text-lg leading-none font-semibold tabular-nums">{d.getDate()}</span>
      <span className={`mt-0.5 text-[11px] leading-none ${tone === 'board' ? 'text-white/70' : 'text-muted'}`}>{month}</span>
    </span>
  );
}

// Partido en curso: el panel azul pista invita a seguir registrando.
function LiveCard({ match: m, players }: { match: Match; players: Player[] }) {
  return (
    <article className="overflow-hidden rounded-2xl bg-board text-white shadow-float">
      <Link to={`/partido/${m.id}`} className="flex items-center gap-3 p-4 transition-colors active:bg-white/5">
        <DateTile ms={m.date} tone="board" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{pairName(players, m.playerIds)}</p>
          <p className="truncate text-sm text-white/70">vs {m.opponentsName}</p>
        </div>
        <span className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-ball pr-2 pl-3.5 text-sm font-semibold text-board">
          Continuar
          <IconChevron className="h-4 w-4" />
        </span>
      </Link>
      <div className="flex border-t border-white/10 text-[13px] font-medium text-white/80">
        <Link to={`/partido/${m.id}/informe`} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 active:bg-white/5">
          <IconReport className="h-4 w-4" />
          Informe
        </Link>
        <Link
          to={`/partido/${m.id}/revision`}
          className="flex min-h-11 flex-1 items-center justify-center gap-1.5 border-l border-white/10 active:bg-white/5"
        >
          <IconReview className="h-4 w-4" />
          Revisión
        </Link>
      </div>
    </article>
  );
}

// Partido terminado: una fila que abre el informe; la revisión queda a un toque a la derecha.
function MatchRow({ match: m, players }: { match: Match; players: Player[] }) {
  return (
    <div className="flex items-center">
      <Link to={`/partido/${m.id}/informe`} className="flex min-w-0 flex-1 items-center gap-3 p-3 transition-colors active:bg-sunken">
        <DateTile ms={m.date} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium">
            {playerName(players, m.playerIds[0])} <span className="text-muted">/</span> {playerName(players, m.playerIds[1])}
          </p>
          <p className="flex items-center gap-1.5 truncate text-[13px] text-soft">
            vs {m.opponentsName}
            {m.mode === 'video' && (
              <span className="flex items-center gap-1 text-muted">
                · <IconVideo className="h-3.5 w-3.5" /> vídeo
              </span>
            )}
          </p>
        </div>
      </Link>
      <Link
        to={`/partido/${m.id}/revision`}
        aria-label="Revisión punto por punto"
        className="flex h-11 w-11 shrink-0 items-center justify-center text-muted transition-colors active:text-ink"
      >
        <IconReview className="h-5 w-5" />
      </Link>
    </div>
  );
}
