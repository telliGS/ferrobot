import type { SessionUser, StaffMember, Supplier } from '../store/types';

/**
 * Identidad y usuarios de demostración.
 *
 * D-09 (nombre y logo) sigue pendiente: por eso el sistema se llama
 * "Ferretería" y el logo es una marca geométrica sin nombre propio.
 * D-03: la autenticación es simulada; estas credenciales viven solo en el
 * frontend y no protegen ningún dato real.
 */
export const shop = {
  name: 'Ferretería',
  subtitle: 'Sistema de gestión de inventario y punto de venta',
  demoNote: 'Datos de demostración · sin conexión a internet',
} as const;

export const demoUsers: SessionUser[] = [
  {
    id: 'u-admin',
    name: 'Guillermo Telli',
    role: 'administrador',
    username: 'admin',
    password: 'demo',
    initials: 'GT',
  },
  {
    id: 'u-vendedor',
    name: 'Lucía Fernández',
    role: 'vendedor',
    username: 'vendedor',
    password: 'demo',
    initials: 'LF',
  },
];

/**
 * Padrón inicial de empleados. Suma un empleado ficticio dado de baja para
 * mostrar el estado inactivo sin quitarte un perfil con el que entrar.
 */
export const initialStaff: StaffMember[] = [
  ...demoUsers.map((user) => ({ ...user, active: true })),
  {
    id: 'u-pedro',
    name: 'Pedro Gómez',
    role: 'vendedor',
    username: 'pedro',
    password: 'demo',
    initials: 'PG',
    active: false,
  },
];

export const initialSuppliers: Supplier[] = [
  {
    id: 's-fijaciones',
    name: 'Fijaciones del Litoral',
    contact: 'Marcos Benítez',
    phone: '0342 555-0142',
    email: 'ventas@fijacioneslitoral.com.ar',
    category: 'Fijaciones',
    leadDays: 3,
  },
  {
    id: 's-aceros',
    name: 'Aceros Paraná',
    contact: 'Silvia Ocampo',
    phone: '0342 555-0188',
    email: 'pedidos@acerosparana.com.ar',
    category: 'Fijaciones y herramientas',
    leadDays: 5,
  },
  {
    id: 's-bremen',
    name: 'Bremen Distribuidora',
    contact: 'Diego Salas',
    phone: '011 555-0210',
    email: 'sucursales@bremen.com.ar',
    category: 'Herramientas',
    leadDays: 7,
  },
  {
    id: 's-pinturas',
    name: 'Pinturerías del Centro',
    contact: 'Ana Villalba',
    phone: '0342 555-0164',
    email: 'mostrador@pinturascentro.com.ar',
    category: 'Químicos',
    leadDays: 2,
  },
  {
    id: 's-corralon',
    name: 'Corralón San José',
    contact: 'Rubén Acosta',
    phone: '0342 555-0199',
    email: 'compras@corralonsanjose.com.ar',
    category: 'Materiales generales',
    leadDays: 4,
  },
  {
    id: 's-electrico',
    name: 'Electro Sur',
    contact: 'Paula Ríos',
    phone: '0342 555-0131',
    email: 'ventas@electrosur.com.ar',
    category: 'Electricidad',
    leadDays: 3,
  },
];
