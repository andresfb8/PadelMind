import { situationTag } from '../domain/helpers';
import type { MatchState } from '../domain/scoring';
import type { Side } from '../domain/types';

function Row(props: { name: string; side: Side; state: MatchState }) {
  const { state, side } = props;
  const s = state.situation;
  const pick = (v: { us: number; them: number }) => (side === 'us' ? v.us : v.them);
  return (
    <div className="flex items-center gap-3 py-1">
      {/* La bola marca quién saca. */}
      <span className={`h-2.5 w-2.5 rounded-full ${s?.server === side ? 'bg-ball' : 'bg-transparent'}`} />
      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{props.name}</span>
      {state.completedSets.map((set, i) => (
        <span key={i} className="w-6 text-center text-lg text-white/55 tabular-nums">{pick(set)}</span>
      ))}
      {s && (
        <>
          <span className="w-6 text-center text-lg font-semibold tabular-nums">{side === 'us' ? s.gamesUs : s.gamesThem}</span>
          <span className="w-11 rounded-md bg-board-cell py-0.5 text-center text-xl font-semibold text-ball tabular-nums">
            {side === 'us' ? s.pointLabelUs : s.pointLabelThem}
          </span>
        </>
      )}
    </div>
  );
}

// El marcador, oscuro como el de una pista, para que se lea de un vistazo bajo el sol.
export default function Scoreboard(props: { usName: string; themName: string; state: MatchState }) {
  const tag = props.state.finished
    ? `PARTIDO TERMINADO · gana ${props.state.winner === 'us' ? props.usName : props.themName}`
    : situationTag(props.state.situation);
  return (
    <div className="flash rounded-2xl bg-board px-3 py-2 text-white shadow-float">
      <Row name={props.usName} side="us" state={props.state} />
      <Row name={props.themName} side="them" state={props.state} />
      <p className="h-5 text-center text-xs font-semibold text-ball">{tag}</p>
    </div>
  );
}
