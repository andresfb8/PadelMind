import { useState } from 'react';
import { EMOTION_GRID, EMOTION_LABEL, POSITIVE_EMOTIONS } from '../domain/helpers';
import type { EmotionTag } from '../domain/types';

export default function EmotionSheet(props: {
  players: { id: string; name: string }[];
  onPick: (playerId: string, tag: EmotionTag) => void;
  onClose: () => void;
}) {
  const [playerId, setPlayerId] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end bg-ink/40" onClick={props.onClose}>
      <div
        className="space-y-3 rounded-t-3xl bg-card p-4 shadow-float"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-center text-sm font-medium text-soft">¿De quién?</p>
        <div className="flex gap-2">
          {props.players.map((p) => (
            <button
              key={p.id}
              onClick={() => setPlayerId(p.id)}
              className={`h-14 flex-1 rounded-xl font-semibold transition-colors ${playerId === p.id ? 'bg-brand text-white' : 'bg-sunken text-ink'}`}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {EMOTION_GRID.map((tag) => (
            <button
              key={tag}
              disabled={playerId === null}
              onClick={() => playerId && props.onPick(playerId, tag)}
              className={`h-16 rounded-xl px-1 text-sm font-medium leading-tight transition-opacity disabled:opacity-35 ${
                POSITIVE_EMOTIONS.includes(tag) ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad'
              }`}
            >
              {EMOTION_LABEL[tag]}
            </button>
          ))}
        </div>
        <button onClick={props.onClose} className="h-12 w-full rounded-xl bg-sunken font-medium">
          Cancelar
        </button>
      </div>
    </div>
  );
}
