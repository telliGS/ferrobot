import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChromeContext, type ChromeValue, type Route } from './chrome';
import { demoUsers, shop } from '../data/shop';
import { useStore } from '../store/useStore';
import type { SessionUser } from '../store/types';
import { LoginView } from '../views/LoginView';
import { PosView } from '../views/PosView';
import { DashboardView } from '../views/DashboardView';
import { InventoryView } from '../views/InventoryView';
import { ReportsView } from '../views/ReportsView';
import { BackupsView } from '../views/BackupsView';
import { HelpView } from '../views/HelpView';

const SESSION_KEY = 'ferrobot.session.v1';

const titles: Record<Route, string> = {
  pos: 'Punto de venta',
  dashboard: 'Tablero y alertas',
  inventory: 'Inventario',
  reports: 'Reportes',
  backups: 'Backups',
  help: 'Ayuda',
};

/**
 * Permisos de navegación de la demo (D-04 sigue abierto: es una propuesta).
 * Se aplican en el único punto de navegación para que un enlace interno no
 * pueda abrir un módulo que el rol no tiene en el riel.
 */
const allowedRoutes: Record<SessionUser['role'], Route[]> = {
  administrador: ['pos', 'dashboard', 'inventory', 'reports', 'backups', 'help'],
  vendedor: ['pos', 'help'],
};

function readSession(): SessionUser | null {
  try {
    const id = window.sessionStorage.getItem(SESSION_KEY);
    return demoUsers.find((user) => user.id === id) ?? null;
  } catch {
    return null;
  }
}

export function AppRoot() {
  const { dispatch } = useStore();
  const [user, setUser] = useState<SessionUser | null>(readSession);
  const [route, setRoute] = useState<Route>(() =>
    readSession()?.role === 'vendedor' ? 'pos' : 'dashboard',
  );
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [inventoryQuery, setInventoryQuery] = useState('');

  const navigate = useCallback(
    (next: Route) => {
      const target = user && allowedRoutes[user.role].includes(next) ? next : 'pos';
      if (route === 'inventory' && target !== 'inventory') setInventoryQuery('');
      setRoute(target);
      if (target !== 'pos') {
        setAssistantOpen(false);
        dispatch({ type: 'sale/dismiss' });
      }
    },
    [dispatch, route, user],
  );

  const logout = useCallback(() => {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* sessionStorage puede estar bloqueado; la sesión vive en memoria. */
    }
    setUser(null);
    setRoute('pos');
    setAssistantOpen(false);
  }, []);

  const toggleAssistant = useCallback(() => {
    if (route !== 'pos') {
      setRoute('pos');
      setAssistantOpen(true);
      return;
    }
    setAssistantOpen((open) => !open);
  }, [route]);

  const closeAssistant = useCallback(() => setAssistantOpen(false), []);

  const openInventoryFor = useCallback(
    (query: string) => {
      setInventoryQuery(query);
      navigate('inventory');
    },
    [navigate],
  );

  const login = useCallback((nextUser: SessionUser) => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, nextUser.id);
    } catch {
      /* La demo funciona igual sin persistencia de sesión. */
    }
    setUser(nextUser);
    setRoute(nextUser.role === 'administrador' ? 'dashboard' : 'pos');
  }, []);

  useEffect(() => {
    document.title = user ? `${titles[route]} · ${shop.name}` : `Acceso · ${shop.name}`;
  }, [route, user]);

  useEffect(() => {
    if (!user) return;
    const role = user.role;

    function onKey(event: KeyboardEvent) {
      if (event.key === 'F5') {
        /* En el POS el panel maneja F5; acá solo hace falta fuera de él. */
        if (route === 'pos') return;
        event.preventDefault();
        setRoute('pos');
        setAssistantOpen(true);
        return;
      }

      const shortcuts: Record<string, Route> = {
        F1: 'pos',
        F3: 'inventory',
        F4: 'reports',
        F6: 'help',
        F7: 'dashboard',
        F8: 'backups',
      };
      const target = shortcuts[event.key];
      if (!target) return;

      const available =
        role === 'administrador' || target === 'pos' || target === 'help';
      if (!available) return;

      event.preventDefault();
      navigate(target);
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, route, user]);

  const chrome = useMemo<ChromeValue | null>(
    () =>
      user
        ? {
            route,
            navigate,
            user,
            logout,
            assistantOpen,
            toggleAssistant,
            closeAssistant,
            openInventoryFor,
          }
        : null,
    [
      assistantOpen,
      closeAssistant,
      logout,
      navigate,
      openInventoryFor,
      route,
      toggleAssistant,
      user,
    ],
  );

  if (!user || !chrome) {
    return <LoginView onLogin={login} />;
  }

  return (
    <ChromeContext.Provider value={chrome}>
      {route === 'pos' && (
        <PosView
          seller={user.name}
          assistantOpen={assistantOpen}
          onAssistantToggle={toggleAssistant}
          onAssistantClose={closeAssistant}
        />
      )}
      {route === 'dashboard' && <DashboardView />}
      {route === 'inventory' && <InventoryView initialQuery={inventoryQuery} />}
      {route === 'reports' && <ReportsView />}
      {route === 'backups' && <BackupsView />}
      {route === 'help' && <HelpView />}
    </ChromeContext.Provider>
  );
}
