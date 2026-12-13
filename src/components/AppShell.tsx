import { NavLink, Outlet } from 'react-router-dom';
import { IconMatches, IconPlayers } from './icons';

// Marco de las pantallas principales: contenido con scroll y barra de pestañas abajo.
// Las pantallas de trabajo (registro, informe, revisión) quedan fuera, a pantalla completa.
export default function AppShell() {
  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
      isActive ? 'text-brand' : 'text-muted'
    }`;

  return (
    <div className="flex h-full flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
      <nav className="border-t border-line bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl">
          <NavLink to="/" end className={tab}>
            <IconMatches />
            Partidos
          </NavLink>
          <NavLink to="/jugadores" className={tab}>
            <IconPlayers />
            Jugadores
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
