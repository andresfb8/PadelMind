import { orderBy, query } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { HeaderAction, ScreenHeader } from '../components/Brand';
import EmotionSheet from '../components/EmotionSheet';
import { IconFlag, IconHeart, IconSwap, IconUndo } from '../components/icons';
import ModeToggle from '../components/ModeToggle';
import OutcomeButtons from '../components/OutcomeButtons';
import Scoreboard from '../components/Scoreboard';
import ShotRow from '../components/ShotRow';
import SyncBadge from '../components/SyncBadge';
import { pairName, playerName, useCoachData } from '../data/CoachData';
import { addEmotion, addPoint, setPointShot, setPointZone, undoPoint, updateMatch } from '../data/mutations';
import { emotionsCol, pointsCol } from '../data/paths';
import { useQuery } from '../data/useQuery';
import { usePendingWrites } from '../data/writeErrors';
import { nextOrder } from '../domain/helpers';
import { computeMatchState } from '../domain/scoring';
import type { Emotion, EmotionTag, Match, Outcome, Player, Point, Shot, Zone } from '../domain/types';
import { useWakeLock } from '../hooks/useWakeLock';

export default function TrackerScreen() {
  const { matchId } = useParams();
  const { uid, matches, players, loading } = useCoachData();
  const match = matches.find((m) => m.id === matchId);
  if (loading) return <p className="p-6 text-muted">Cargando…</p>;
  // Justo después de crear un partido puede tardar un instante en llegar a la lista local.
  if (!match) return <p className="p-6 text-muted">Abriendo partido… <Link to="/" className="underline">Volver</Link></p>;
  return <Tracker uid={uid} match={match} players={players} />;
}

const SHOT_ROW_MS = 4000;
// Ventana en la que se ignoran toques repetidos al registrar un punto (doble toque accidental).
const TAP_LOCKOUT_MS = 350;

function Tracker({ uid, match, players }: { uid: string; match: Match; players: Player[] }) {
  useWakeLock();
  const navigate = useNavigate();
  const pointsQ = useQuery<Point>(useMemo(() => query(pointsCol(uid, match.id), orderBy('order')), [uid, match.id]));
  const emotionsQ = useQuery<Emotion>(
    useMemo(() => query(emotionsCol(uid, match.id), orderBy('timestamp')), [uid, match.id]),
  );
  const pendingWrites = usePendingWrites();
  const points = pointsQ.data;
  const emotions = emotionsQ.data;

  const state = useMemo(
    () => computeMatchState(points, match.format, match.firstServer),
    [points, match.format, match.firstServer],
  );

  // Punto para el que se ofrece la fila de golpes; null si no se muestra.
  const [shotFor, setShotFor] = useState<string | null>(null);
  const [emotionOpen, setEmotionOpen] = useState(false);
  const video = match.mode === 'video';
  const shotPoint = shotFor ? points.find((p) => p.id === shotFor) : undefined;

  useEffect(() => {
    if (!shotFor || video) return; // en modo vídeo la fila se queda hasta el siguiente punto
    const timer = setTimeout(() => setShotFor(null), SHOT_ROW_MS);
    return () => clearTimeout(timer);
  }, [shotFor, video]);

  const leftId = match.leftPlayerId;
  const rightId = match.playerIds.find((id) => id !== leftId) ?? match.playerIds[1];
  const closed = match.status === 'completed';
  const locked = state.finished || closed;
  const lastPoint = points[points.length - 1];

  // Último orden asignado y última pulsación aceptada: evitan órdenes repetidos y dobles registros.
  const lastOrderRef = useRef(0);
  const lastTapRef = useRef(0);

  const register = (outcome: Outcome, playerId: string | null) => {
    if (locked) return;
    const tapAt = Date.now();
    if (tapAt - lastTapRef.current < TAP_LOCKOUT_MS) return;
    lastTapRef.current = tapAt;
    const order = nextOrder(Math.max(lastOrderRef.current, points[points.length - 1]?.order ?? 0), tapAt);
    lastOrderRef.current = order;
    const id = addPoint(uid, match.id, { order, outcome, playerId });
    // Solo los puntos de nuestra pareja con jugador ofrecen elegir golpe.
    setShotFor(playerId ? id : null);
  };

  const pickShot = (shot: Shot) => {
    if (!shotFor) return;
    if (video) {
      // Con el vídeo en pausa hay tiempo para corregir: tocar el golpe elegido lo quita y la fila no se cierra.
      setPointShot(uid, match.id, shotFor, shotPoint?.shot === shot ? null : shot);
      return;
    }
    setPointShot(uid, match.id, shotFor, shot);
    setShotFor(null);
  };

  const pickZone = (zone: Zone) => {
    if (shotFor) setPointZone(uid, match.id, shotFor, shotPoint?.zone === zone ? null : zone);
  };

  const undo = () => {
    if (!lastPoint || closed) return;
    undoPoint(uid, match.id, lastPoint, emotions);
    setShotFor(null);
  };

  const pickEmotion = (playerId: string, tag: EmotionTag) => {
    addEmotion(uid, match.id, { playerId, tag, afterPointId: lastPoint?.id ?? null });
    setEmotionOpen(false);
  };

  const swapSides = () => updateMatch(uid, match.id, { leftPlayerId: rightId });

  const finish = () => {
    const question = state.finished ? '¿Cerrar el partido?' : 'El partido no ha terminado. ¿Finalizarlo igualmente?';
    if (!window.confirm(question)) return;
    updateMatch(uid, match.id, { status: 'completed' });
    navigate(`/partido/${match.id}/informe`);
  };

  return (
    <div
      className="mx-auto flex h-full max-w-xl flex-col gap-2 px-3 pb-3"
    >
      <ScreenHeader
        title={`vs ${match.opponentsName}`}
        subtitle={video ? 'Registro desde vídeo' : 'Registro en directo'}
        actions={
          !closed && (
            <>
              <button
                onClick={swapSides}
                aria-label="Cambiar lados"
                className="flex h-11 w-11 items-center justify-center rounded-full text-soft transition-colors active:bg-sunken"
              >
                <IconSwap className="h-5 w-5" />
              </button>
              <HeaderAction onClick={finish} tone={state.finished ? 'good' : undefined}>
                <IconFlag className="h-[18px] w-[18px]" />
                Finalizar
              </HeaderAction>
            </>
          )
        }
      />

      <Scoreboard
        key={points.length}
        usName={pairName(players, match.playerIds)}
        themName={match.opponentsName}
        state={state}
      />
      <div className="flex items-center justify-between gap-2">
        <ModeToggle mode={match.mode} disabled={closed} onChange={(mode) => updateMatch(uid, match.id, { mode })} />
        <SyncBadge hasPending={pointsQ.hasPending || emotionsQ.hasPending || pendingWrites > 0} pendingPoints={pointsQ.pending} />
      </div>

      {/* La fila de golpes flota sobre este hueco: nunca cambia el layout ni mueve los botones. */}
      <div className="relative min-h-0 flex-1">
        {closed && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <p className="text-soft">Partido cerrado</p>
            <Link to={`/partido/${match.id}/informe`} className="rounded-full bg-brand px-5 py-3 font-medium text-white">
              Ver informe
            </Link>
          </div>
        )}
        {shotFor && !closed && (
          <ShotRow
            onPick={pickShot}
            selected={shotPoint?.shot ?? null}
            zone={video ? { selected: shotPoint?.zone ?? null, onPick: pickZone } : undefined}
          />
        )}
      </div>

      <OutcomeButtons
        left={{ id: leftId, name: playerName(players, leftId) }}
        right={{ id: rightId, name: playerName(players, rightId) }}
        disabled={locked}
        compact={video}
        onRegister={register}
      />

      <div className="flex gap-2">
        <button
          onClick={undo}
          disabled={!lastPoint || closed}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-card font-medium shadow-card transition-colors active:bg-sunken disabled:opacity-40"
        >
          <IconUndo className="h-5 w-5" />
          Deshacer
        </button>
        <button
          onClick={() => setEmotionOpen(true)}
          disabled={closed}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-card font-medium shadow-card transition-colors active:bg-sunken disabled:opacity-40"
        >
          <IconHeart className="h-5 w-5" />
          Emoción
        </button>
      </div>

      {emotionOpen && (
        <EmotionSheet
          players={[
            { id: leftId, name: playerName(players, leftId) },
            { id: rightId, name: playerName(players, rightId) },
          ]}
          onPick={pickEmotion}
          onClose={() => setEmotionOpen(false)}
        />
      )}
    </div>
  );
}
