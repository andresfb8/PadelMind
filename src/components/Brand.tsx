import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { initials } from '../domain/library';
import type { Player } from '../domain/types';
import { IconBack } from './icons';

// La bola del logo, en plano: amarillo de bola con sus dos costuras.
export function BallMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="15" fill="var(--color-ball)" />
      <path d="M5 8.5Q16 16 5 23.5M27 8.5Q16 16 27 23.5" fill="none" stroke="var(--color-ball-ink)" strokeWidth="1.6" />
    </svg>
  );
}

const SIDE_COLOR = { derecha: 'bg-brand text-white', reves: 'bg-board text-white' } as const;

// Iniciales del jugador; el color dice el lado en el que juega (derecha o revés).
export function Avatar({ player, size = 'md', className = '' }: { player: Player | undefined; size?: 'sm' | 'md'; className?: string }) {
  const color = player?.side ? SIDE_COLOR[player.side] : 'bg-sunken text-soft';
  const box = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-11 w-11 text-sm';
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${box} ${color} ${className}`}>
      {initials(player?.name ?? '?')}
    </span>
  );
}

export function PairAvatars({ a, b, size = 'md' }: { a: Player | undefined; b: Player | undefined; size?: 'sm' | 'md' }) {
  return (
    <span className="flex shrink-0">
      <Avatar player={a} size={size} className="ring-2 ring-card" />
      <Avatar player={b} size={size} className="-ml-2 ring-2 ring-card" />
    </span>
  );
}

// Cabecera de las pantallas de trabajo: flecha atrás, título y acciones a la derecha.
export function ScreenHeader(props: { title: string; subtitle?: string; back?: string; actions?: ReactNode }) {
  return (
    <header className="flex items-center gap-1 px-2 pt-2 pb-1">
      <Link
        to={props.back ?? '/'}
        aria-label="Volver"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-soft transition-colors active:bg-sunken"
      >
        <IconBack />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[17px] leading-tight font-semibold">{props.title}</h1>
        {props.subtitle && <p className="truncate text-xs text-muted">{props.subtitle}</p>}
      </div>
      {props.actions && <div className="flex shrink-0 items-center">{props.actions}</div>}
    </header>
  );
}

// Botón de texto compacto para las acciones de una cabecera.
export function HeaderAction(props: { onClick?: () => void; to?: string; children: ReactNode; tone?: 'brand' | 'good' }) {
  const color = props.tone === 'good' ? 'text-good' : props.tone === 'brand' ? 'text-brand' : 'text-soft';
  const cls = `flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors active:bg-sunken ${color}`;
  return props.to ? (
    <Link to={props.to} className={cls}>{props.children}</Link>
  ) : (
    <button onClick={props.onClick} className={cls}>{props.children}</button>
  );
}
