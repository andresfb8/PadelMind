import type { Outcome } from '../domain/types';

type Register = (outcome: Outcome, playerId: string | null) => void;

// Botones grandes de color lleno: verde gana, ámbar no forzado, rojo pierde. Se leen bajo el sol.
const BTN =
  'rounded-xl font-semibold text-white shadow-card transition-[transform,filter] duration-150 active:scale-[0.97] active:brightness-110 disabled:opacity-35';
const QUIET =
  'rounded-xl border border-line bg-card text-sm font-medium text-ink shadow-card transition-[transform,background-color] duration-150 active:scale-[0.97] active:bg-sunken disabled:opacity-35';

function PlayerColumn(props: { name: string; playerId: string; disabled: boolean; compact: boolean; onRegister: Register }) {
  const { playerId, disabled, compact, onRegister } = props;
  const h = compact ? 'h-12' : 'h-16';
  return (
    <div className="flex flex-1 flex-col gap-2">
      <p className="truncate text-center text-[13px] font-medium text-soft">{props.name}</p>
      <button disabled={disabled} onClick={() => onRegister('winner_nuestro', playerId)} className={`${BTN} ${h} bg-green-700`}>
        Winner
      </button>
      <button disabled={disabled} onClick={() => onRegister('no_forzado_nuestro', playerId)} className={`${BTN} ${h} bg-amber-700`}>
        No forzado
      </button>
      <button disabled={disabled} onClick={() => onRegister('forzado_nuestro', playerId)} className={`${BTN} ${h} bg-red-700`}>
        Forzado
      </button>
    </div>
  );
}

// `compact` (modo vídeo): botones más bajos para dejar sitio al panel de golpe y zona, que queda abierto.
// Con el vídeo en pausa no hay prisa, y el tamaño no cambia al abrirse el panel, así que nada se mueve bajo el dedo.
export default function OutcomeButtons(props: {
  left: { id: string; name: string };
  right: { id: string; name: string };
  disabled: boolean;
  compact?: boolean;
  onRegister: Register;
}) {
  const { disabled, onRegister } = props;
  const compact = props.compact ?? false;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <PlayerColumn name={props.left.name} playerId={props.left.id} disabled={disabled} compact={compact} onRegister={onRegister} />
        <PlayerColumn name={props.right.name} playerId={props.right.id} disabled={disabled} compact={compact} onRegister={onRegister} />
      </div>
      <div className="flex gap-2">
        <button disabled={disabled} onClick={() => onRegister('error_rival', null)} className={`${BTN} ${compact ? 'h-12' : 'h-14'} flex-1 bg-green-700`}>
          Error rival
        </button>
        <button disabled={disabled} onClick={() => onRegister('winner_rival', null)} className={`${BTN} ${compact ? 'h-12' : 'h-14'} flex-1 bg-red-700`}>
          Winner rival
        </button>
      </div>
      <div className="flex gap-2">
        <button disabled={disabled} onClick={() => onRegister('nuestro_sin_detalle', null)} className={`${QUIET} ${compact ? 'h-10' : 'h-11'} flex-1`}>
          Punto nuestro
        </button>
        <button disabled={disabled} onClick={() => onRegister('rival_sin_detalle', null)} className={`${QUIET} ${compact ? 'h-10' : 'h-11'} flex-1`}>
          Punto rival
        </button>
      </div>
    </div>
  );
}
