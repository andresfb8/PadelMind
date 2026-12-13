import { orderBy, query } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HeaderAction, ScreenHeader } from '../components/Brand';
import { IconPlus } from '../components/icons';
import MatchDataEditor from '../components/review/MatchDataEditor';
import PointEditor from '../components/review/PointEditor';
import { pairName, playerName, useCoachData } from '../data/CoachData';
import { addEmotion, deleteEmotion, deletePoint, insertPoint, updateMatch, updatePoint } from '../data/mutations';
import { emotionsCol, pointsCol } from '../data/paths';
import { useQuery } from '../data/useQuery';
import { setsLabel } from '../domain/analytics/report';
import { OUTCOME_LABEL, SHOT_LABEL, ZONE_LABEL } from '../domain/helpers';
import { insertOrder } from '../domain/ordering';
import { buildReviewRows, draftOf, emptyDraft, type PointFields, type ReviewRow } from '../domain/review';
import { computeMatchState } from '../domain/scoring';
import type { Emotion, Match, Player, Point } from '../domain/types';

export default function ReviewScreen() {
  const { matchId } = useParams();
  const { uid, matches, players, loading } = useCoachData();
  const match = matches.find((m) => m.id === matchId);
  if (loading) return <p className="p-6 text-muted">Cargando…</p>;
  if (!match) {
    return (
      <p className="p-6 text-muted">
        Partido no encontrado. <Link to="/" className="underline">Volver</Link>
      </p>
    );
  }
  return <Review uid={uid} match={match} players={players} />;
}

type Editing =
  | { kind: 'edit'; pointId: string }
  | { kind: 'insert'; index: number; where: 'before' | 'after' };

function RowButton({ row, name, onClick }: { row: ReviewRow; name: (id: string) => string; onClick: () => void }) {
  const { point } = row;
  return (
    <button
      onClick={onClick}
      className={`w-full rounded-xl border p-3 text-left transition-colors active:bg-sunken ${
        row.missing.length > 0 ? 'border-warn/30 bg-card' : 'border-line bg-card'
      } ${row.extra ? 'opacity-60' : ''} shadow-card`}
    >
      <div className="flex justify-between gap-2 text-xs text-muted tabular-nums">
        <span>
          {row.number} · {row.situation ?? 'Sobrante: después del final del partido'}
        </span>
        {row.emotions.length > 0 && <span>{row.emotions.length} emoc.</span>}
      </div>
      <p className="mt-0.5 font-medium">
        {OUTCOME_LABEL[point.outcome]}
        {point.playerId && ` · ${name(point.playerId)}`}
      </p>
      {point.playerId && (
        <p className="text-sm text-soft">
          {point.shot ? SHOT_LABEL[point.shot] : '—'} · {point.zone ? ZONE_LABEL[point.zone] : '—'}
        </p>
      )}
      {row.missing.length > 0 && <p className="mt-1 text-xs font-medium text-warn">Falta: {row.missing.join(', ')}</p>}
    </button>
  );
}

function Review({ uid, match, players }: { uid: string; match: Match; players: Player[] }) {
  const pointsQ = useQuery<Point>(useMemo(() => query(pointsCol(uid, match.id), orderBy('order')), [uid, match.id]));
  const emotionsQ = useQuery<Emotion>(
    useMemo(() => query(emotionsCol(uid, match.id), orderBy('timestamp')), [uid, match.id]),
  );
  const points = pointsQ.data;
  const emotions = emotionsQ.data;

  const state = useMemo(
    () => computeMatchState(points, match.format, match.firstServer),
    [points, match.format, match.firstServer],
  );
  const rows = useMemo(() => buildReviewRows(points, state, emotions), [points, state, emotions]);

  const [editing, setEditing] = useState<Editing | null>(null);
  const [onlyMissing, setOnlyMissing] = useState(false);

  if (pointsQ.loading) return <p className="p-6 text-muted">Cargando…</p>;

  const name = (id: string) => playerName(players, id);
  const ourPlayers = match.playerIds.map((id) => ({ id, name: name(id) }));
  const incomplete = rows.filter((r) => r.missing.length > 0).length;
  const shown = onlyMissing ? rows.filter((r) => r.missing.length > 0) : rows;
  const editedRow = editing?.kind === 'edit' ? rows.find((r) => r.point.id === editing.pointId) : undefined;
  // El siguiente punto por completar después del que se está editando (para "Guardar y pasar al siguiente").
  const nextIncomplete = editedRow ? rows.find((r) => r.number > editedRow.number && r.missing.length > 0) : undefined;

  const saveEdit = (fields: PointFields) => {
    if (editing?.kind === 'edit') updatePoint(uid, match.id, editing.pointId, fields);
    setEditing(null);
  };

  const saveAndNext = (fields: PointFields) => {
    if (editing?.kind === 'edit') updatePoint(uid, match.id, editing.pointId, fields);
    setEditing(nextIncomplete ? { kind: 'edit', pointId: nextIncomplete.point.id } : null);
  };

  const saveInsert = (fields: PointFields) => {
    if (editing?.kind !== 'insert') return;
    const order = insertOrder(points, editing.index, editing.where, Date.now());
    if (order === null) {
      window.alert('No se puede insertar ahí: los puntos están demasiado pegados.');
      return;
    }
    insertPoint(uid, match.id, { ...fields, order });
    setEditing(null);
  };

  const remove = (row: ReviewRow) => {
    if (!window.confirm(`¿Borrar el punto ${row.number}? También se borran sus emociones.`)) return;
    deletePoint(uid, match.id, row.point, emotions);
    setEditing(null);
  };

  return (
    <div className="mx-auto h-full max-w-xl overflow-y-auto">
      <ScreenHeader
        title={`${pairName(players, match.playerIds)} vs ${match.opponentsName}`}
        subtitle={`${setsLabel(state)} · ${rows.length} ${rows.length === 1 ? 'punto' : 'puntos'}`}
        actions={
          <>
            <HeaderAction to={`/partido/${match.id}/informe`}>Informe</HeaderAction>
            {match.status === 'in_progress' && (
              <HeaderAction to={`/partido/${match.id}`} tone="brand">Registro</HeaderAction>
            )}
          </>
        }
      />

      <div className="space-y-3 px-4 pt-2 pb-8">

        <MatchDataEditor key={match.id} match={match} onChange={(patch) => updateMatch(uid, match.id, patch)} />

        <div className="flex rounded-xl bg-sunken p-1 text-sm">
          <button
            onClick={() => setOnlyMissing(false)}
            className={`min-h-9 flex-1 rounded-lg font-medium transition-colors ${!onlyMissing ? 'bg-card text-ink shadow-card' : 'text-soft'}`}
          >
            Todos <span className="text-muted tabular-nums">{rows.length}</span>
          </button>
          <button
            onClick={() => setOnlyMissing(true)}
            className={`min-h-9 flex-1 rounded-lg font-medium transition-colors ${onlyMissing ? 'bg-card text-ink shadow-card' : 'text-soft'}`}
          >
            Por completar <span className={`tabular-nums ${incomplete > 0 ? 'text-warn' : 'text-muted'}`}>{incomplete}</span>
          </button>
        </div>

        <div className="space-y-2">
          {shown.length === 0 && (
            <p className="py-6 text-center text-muted">
              {rows.length === 0 ? 'Todavía no hay puntos.' : 'No queda ningún punto por completar.'}
            </p>
          )}
          {shown.map((row) => (
            <RowButton key={row.point.id} row={row} name={name} onClick={() => setEditing({ kind: 'edit', pointId: row.point.id })} />
          ))}
        </div>

        <button
          onClick={() => setEditing({ kind: 'insert', index: Math.max(points.length - 1, 0), where: 'after' })}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-card font-medium text-brand transition-colors active:bg-sunken"
        >
          <IconPlus className="h-5 w-5" />
          Añadir punto al final
        </button>
      </div>

      {editing?.kind === 'edit' && editedRow && (
        <PointEditor
          key={editing.pointId}
          title={`Punto ${editedRow.number}`}
          initial={draftOf(editedRow.point)}
          players={ourPlayers}
          onSave={saveEdit}
          onSaveAndNext={nextIncomplete ? saveAndNext : undefined}
          onClose={() => setEditing(null)}
          existing={{
            emotions: editedRow.emotions,
            onAddEmotion: (playerId, tag) => addEmotion(uid, match.id, { playerId, tag, afterPointId: editedRow.point.id }),
            onDeleteEmotion: (emotionId) => deleteEmotion(uid, match.id, emotionId),
            onInsertBefore: () => setEditing({ kind: 'insert', index: editedRow.number - 1, where: 'before' }),
            onInsertAfter: () => setEditing({ kind: 'insert', index: editedRow.number - 1, where: 'after' }),
            onDelete: () => remove(editedRow),
          }}
        />
      )}
      {editing?.kind === 'insert' && (
        <PointEditor
          key={`nuevo-${editing.index}-${editing.where}`}
          title="Punto nuevo"
          initial={emptyDraft}
          players={ourPlayers}
          onSave={saveInsert}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
