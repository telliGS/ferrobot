import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChromeContext, type ChromeValue, type PosReveal, type Route } from './chrome';
import { shop } from '../data/shop';
import { useStore } from '../store/useStore';
import type { SessionUser } from '../store/types';
import { FerrobotPanel } from '../components/FerrobotPanel';
import { LoginView } from '../views/LoginView';
import { PosView } from '../views/PosView';
import { DashboardView } from '../views/DashboardView';
import { InventoryView } from '../views/InventoryView';
import { ReportsView } from '../views/ReportsView';
import { BackupsView } from '../views/BackupsView';
import { StaffView } from '../views/StaffView';
import { HelpView } from '../views/HelpView';

const SESSION_KEY = 'ferrobot.session.v1';

const titles: Record<Route, string> = {
  pos: 'Punto de venta',
  dashboard: 'Tablero y alertas',
  inventory: 'Inventario',
  reports: 'Reportes',
  backups: 'Backups',
  staff: 'Empleados',
  help: 'Ayuda',
};

/**
 * Permisos de navegación de la demo (D-04 sigue abierto: es una propuesta).
 * Se aplican en el único punto de navegación para que un enlace interno no
 * pueda abrir un módulo que el rol no tiene en el riel.
 */
const allowedRoutes: Record<SessionUser['role'], Route[]> = {
  administrador: ['pos', 'dashboard', 'inventory', 'reports', 'backups', 'staff', 'help'],
  vendedor: ['pos', 'help'],
};

function readSessionId(): string | null {
  try {
    return window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function AppRoot() {
  const { state, dispatch } = useStore();
  const [sessionId, setSessionId] = useState<string | null>(readSessionId);
  const user = useMemo(() => {
    if (!sessionId) return null;
    const found = state.staff.find((member) => member.id === sessionId);
    return found && found.active ? found : null;
  }, [sessionId, state.staff]);

  const [route, setRoute] = useState<Route>(() => {
    const id = readSessionId();
    const found = id ? state.staff.find((member) => member.id === id && member.active) : null;
    return found?.role === 'vendedor' ? 'pos' : 'dashboard';
  });
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [posReveal, setPosReveal] = useState<PosReveal | null>(null);
  const [inventoryQuery, setInventoryQuery] = useState('');
  const [inventoryStart, setInventoryStart] = useState<'new' | null>(null);

  const navigate = useCallback(
    (next: Route) => {
      const target = user && allowedRoutes[user.role].includes(next) ? next : 'pos';
      if (route === 'inventory' && target !== 'inventory') {
        setInventoryQuery('');
        setInventoryStart(null);
      }
      if (target !== route) setAssistantOpen(false);
      if (target !== 'pos') {
        setPosReveal(null);
        dispatch({ type: 'sale/dismiss' });
      }
      setRoute(target);
    },
    [dispatch, route, user],
  );

  const logout = useCallback(() => {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* sessionStorage puede estar bloqueado; la sesión vive en memoria. */
    }
    setSessionId(null);
    setRoute('pos');
    setAssistantOpen(false);
    setPosReveal(null);
  }, []);

  /* El chat se abre sobre la vista actual: solo el POS lo integra a su grilla. */
  const toggleAssistant = useCallback(() => {
    setAssistantOpen((open) => !open);
  }, []);

  const closeAssistant = useCallback(() => setAssistantOpen(false), []);

  const openInventoryFor = useCallback(
    (query: string) => {
      setInventoryQuery(query);
      setInventoryStart(null);
      navigate('inventory');
    },
    [navigate],
  );

  const openNewProduct = useCallback(() => {
    setInventoryQuery('');
    setInventoryStart('new');
    navigate('inventory');
  }, [navigate]);

  /* Elegir una tarjeta de Ferrobot fuera del POS es el único salto al mostrador:
     abre el catálogo con esa variante ya señalada. */
  const revealInPos = useCallback(
    (productId: string, variantId: string) => {
      const product = state.products.find((item) => item.id === productId);
      if (!product) return;
      setPosReveal({ productId, variantId, productCode: product.code });
      setAssistantOpen(false);
      navigate('pos');
    },
    [navigate, state.products],
  );

  const login = useCallback((nextUser: SessionUser) => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, nextUser.id);
    } catch {
      /* La demo funciona igual sin persistencia de sesión. */
    }
    setSessionId(nextUser.id);
    setRoute(nextUser.role === 'administrador' ? 'dashboard' : 'pos');
    setAssistantOpen(false);
    setPosReveal(null);
  }, []);

  useEffect(() => {
    document.title = user ? `${titles[route]} · ${shop.name}` : `Acceso · ${shop.name}`;
  }, [route, user]);

  useEffect(() => {
    if (!user) return;
    const role = user.role;

    function onKey(event: KeyboardEvent) {
      if (event.key === 'F5') {
        /* En el POS el panel maneja F5; en el resto abre el chat sobre la vista. */
        if (route === 'pos') return;
        event.preventDefault();
        toggleAssistant();
        return;
      }

      const shortcuts: Record<string, Route> = {
        F1: 'pos',
        F3: 'inventory',
        F4: 'reports',
        F6: 'help',
        F7: 'dashboard',
        F8: 'backups',
        F9: 'staff',
      };
      const target = shortcuts[event.key];
      if (!target) return;

      if (!allowedRoutes[role].includes(target)) return;

      event.preventDefault();
      navigate(target);
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, route, toggleAssistant, user]);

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
            openNewProduct,
          }
        : null,
    [
      assistantOpen,
      closeAssistant,
      logout,
      navigate,
      openInventoryFor,
      openNewProduct,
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
          initialReveal={posReveal}
          assistantOpen={assistantOpen}
          onAssistantToggle={toggleAssistant}
          onAssistantClose={closeAssistant}
        />
      )}
      {route === 'dashboard' && <DashboardView />}
      {route === 'inventory' && (
        <InventoryView initialQuery={inventoryQuery} initialNewProduct={inventoryStart === 'new'} />
      )}
      {route === 'reports' && <ReportsView />}
      {route === 'backups' && <BackupsView />}
      {route === 'staff' && <StaffView />}
      {route === 'help' && <HelpView />}

      {route !== 'pos' && (
        <FerrobotPanel
          open={assistantOpen}
          overlay
          revealLabel="Ver en el POS"
          products={state.products}
          onClose={closeAssistant}
          onReveal={revealInPos}
        />
      )}
    </ChromeContext.Provider>
  );
}
