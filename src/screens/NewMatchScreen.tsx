import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ScreenHeader } from '../components/Brand';
import Choice from '../components/Choice';
import { pairName, playerName, useCoachData } from '../data/CoachData';
import { createMatch } from '../data/mutations';
import { dateFromInput, dateInputValue } from '../domain/format';
import type { Match, MatchFormat, Side } from '../domain/types';

export default function NewMatchScreen() {
  const { uid, players, pairs } = useCoachData();
  const navigate = useNavigate();
  const [pairId, setPairId] = useState('');
  const [leftPlayerId, setLeftPlayerId] = useState('');
  const [opponentsName, setOpponentsName] = useState('');
  const [deuce, setDeuce] = useState<MatchFormat['deuce']>('punto_de_oro');
  const [finalSet, setFinalSet] = useState<MatchFormat['finalSet']>('set_completo');
  const [firstServer, setFirstServer] = useState<Side>('us');
  const [mode, setMode] = useState<Match['mode']>('directo');
  const [dateText, setDateText] = useState(() => dateInputValue(Date.now()));

  const pair = pairs.find((p) => p.id === pairId);

  const choosePair = (id: string) => {
    setPairId(id);
    const chosen = pairs.find((p) => p.id === id);
    if (!chosen) return;
    // El jugador de revés ocupa por defecto la columna izquierda.
    const reves = chosen.playerIds.find((pid) => players.find((p) => p.id === pid)?.side === 'reves');
    setLeftPlayerId(reves ?? chosen.playerIds[0]);
  };

  const start = () => {
    if (!pair) return;
    const id = createMatch(uid, {
      pairId: pair.id,
      playerIds: pair.playerIds,
      leftPlayerId,
      opponentsName: opponentsName.trim() || 'Rivales',
      format: { deuce, finalSet },
      firstServer,
      mode,
      // En directo el partido es de hoy; desde un vídeo se puede elegir el día en que se jugó.
      date: mode === 'video' ? (dateFromInput(dateText) ?? undefined) : undefined,
    });
    navigate(`/partido/${id}`);
  };

  const field = 'w-full rounded-xl border border-line bg-card p-3 text-[15px]';

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col">
      <ScreenHeader title="Nuevo partido" />

      {pairs.length === 0 ? (
        <div className="m-4 rounded-2xl border border-line bg-card p-6 text-center shadow-card">
          <p className="text-soft">Primero crea una pareja</p>
          <Link to="/jugadores" className="mt-3 inline-block rounded-full bg-brand px-5 py-3 font-medium text-white">
            Ir a Jugadores
          </Link>
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pt-2 pb-4">
            <section className="space-y-4 rounded-2xl border border-line bg-card p-4 shadow-card">
              <div className="space-y-1.5">
                <p className="text-[13px] font-medium text-soft">Pareja</p>
                <select value={pairId} onChange={(e) => choosePair(e.target.value)} className={field}>
                  <option value="">Elige pareja</option>
                  {pairs.map((p) => (
                    <option key={p.id} value={p.id}>{pairName(players, p.playerIds)}</option>
                  ))}
                </select>
              </div>

              {pair && (
                <Choice
                  label="Juega en la izquierda"
                  value={leftPlayerId}
                  options={pair.playerIds.map((id) => ({ value: id, label: playerName(players, id) }))}
                  onChange={setLeftPlayerId}
                />
              )}

              <div className="space-y-1.5">
                <p className="text-[13px] font-medium text-soft">Rivales</p>
                <input
                  value={opponentsName}
                  onChange={(e) => setOpponentsName(e.target.value)}
                  placeholder="Nombre de los rivales"
                  className={field}
                />
              </div>
            </section>

            <section className="space-y-4 rounded-2xl border border-line bg-card p-4 shadow-card">
              <Choice
                label="En 40-40"
                value={deuce}
                options={[
                  { value: 'punto_de_oro', label: 'Punto de oro' },
                  { value: 'ventajas', label: 'Ventajas' },
                ]}
                onChange={setDeuce}
              />
              <Choice
                label="Tercer set"
                value={finalSet}
                options={[
                  { value: 'set_completo', label: 'Set completo' },
                  { value: 'super_tiebreak', label: 'Súper tie-break' },
                ]}
                onChange={setFinalSet}
              />
              <Choice
                label="Saca primero"
                value={firstServer}
                options={[
                  { value: 'us', label: 'Nosotros' },
                  { value: 'them', label: 'Rivales' },
                ]}
                onChange={setFirstServer}
              />
            </section>

            <section className="space-y-4 rounded-2xl border border-line bg-card p-4 shadow-card">
              <Choice
                label="Cómo vas a registrar"
                value={mode}
                options={[
                  { value: 'directo', label: 'En directo' },
                  { value: 'video', label: 'Desde vídeo' },
                ]}
                onChange={setMode}
              />
              {mode === 'video' && (
                <div className="space-y-1.5">
                  <p className="text-[13px] font-medium text-soft">Fecha en que se jugó</p>
                  <input type="date" value={dateText} onChange={(e) => setDateText(e.target.value)} className={field} />
                </div>
              )}
            </section>
          </div>

          <div className="border-t border-line bg-card/95 px-4 py-3 backdrop-blur">
            <button
              onClick={start}
              disabled={!pair}
              className="h-14 w-full rounded-xl bg-brand text-[17px] font-semibold text-white transition-colors active:bg-brand-strong disabled:opacity-40"
            >
              Empezar partido
            </button>
          </div>
        </>
      )}
    </div>
  );
}
