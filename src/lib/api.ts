import type { Product } from '../data/catalog';
import type {
  AllowedInstallments,
  PaymentBreakdown,
  PaymentMethod,
} from '../data/sale';

const defaultHost =
  typeof window !== 'undefined' && window.location.hostname
    ? window.location.hostname
    : 'localhost';

export const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ||
  `http://${defaultHost}:3000`;

const LEGACY_TOKEN_KEY = 'ferrobot_token';
const USER_KEY = 'ferrobot_user';

export type SectionId =
  | 'dashboard'
  | 'pos'
  | 'caja'
  | 'catalogo'
  | 'inventario'
  | 'reportes'
  | 'sistema'
  | 'ayuda';

export type HealthResponse = {
  ok: boolean;
  db: string;
  cached_vectors: number;
};

export type UserRole = 'ADMIN' | 'VENDEDOR';

export type SessionUser = {
  id: number;
  name: string;
  username: string;
  email: string;
  role: UserRole;
};

export type ApiCategory = {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
};

export type ApiBrand = {
  id: number;
  name: string;
  active: boolean;
};

export type ApiAdminVariant = {
  id: number;
  productId: number;
  sku: string;
  label: string;
  order: number;
  price: number;
  cost?: number;
  stock: number;
  minStock: number;
  stockState: 'ok' | 'low' | 'out';
  location: string;
  tagsExtra: string;
  active: boolean;
};

export type ApiAdminProduct = {
  id: number;
  code: string;
  name: string;
  brand: string;
  brandId: number;
  categoryId: number;
  category: string;
  providerId: number;
  provider?: string;
  kind: 'measure' | 'option';
  description: string;
  aiDescription: string | null;
  tags: string;
  image?: string;
  active: boolean;
  variants: ApiAdminVariant[];
};

export type ApiCatalogResponse = {
  categories: ApiCategory[];
  brands: ApiBrand[];
  products: ApiAdminProduct[];
};

export type PaymentRulesDto = {
  efectivo: {
    discountPct: number;
    supportsChange: boolean;
  };
  transferencia: {
    adjustmentPct: number;
  };
  tarjeta: {
    installments: Array<{
      count: AllowedInstallments;
      surchargePct: number;
    }>;
  };
};

export type ApiSaleSummary = {
  id: number;
  number: string;
  at: string;
  payment: PaymentMethod;
  status: 'CONFIRMADA' | 'ANULADA';
  total: number;
  notes: string | null;
  seller: {
    id: number;
    name: string;
  };
};

export type ApiSaleResponse = ApiSaleSummary & {
  lines: Array<{
    variantId: number;
    productId: number;
    sku: string;
    productCode: string;
    productName: string;
    brand: string;
    variantLabel: string;
    qty: number;
    unitPrice: number;
    subtotal: number;
  }>;
  pricing?: PaymentBreakdown;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
};

export type CashCloseResponse = {
  from: string;
  to: string;
  cantidadConfirmadas: number;
  totalConfirmado: number;
  cantidadAnuladas: number;
  totalAnulado: number;
  porFormaPago: {
    efectivo: { count: number; total: number };
    transferencia: { count: number; total: number };
    tarjeta: { count: number; total: number };
  };
  porVendedor?: Array<{
    userId: number;
    name: string;
    count: number;
    total: number;
  }>;
};

export type StockMovementDto = {
  id: number;
  variantId: number;
  sku: string;
  productName: string;
  variantLabel: string;
  userId: number;
  userName: string;
  type: 'INGRESO' | 'EGRESO' | 'AJUSTE';
  qty: number;
  previousStock: number;
  newStock: number;
  reason: string;
  saleId: number | null;
  at: string;
};

export type StockAlertDto = {
  id: number;
  variantId: number;
  sku: string;
  productId: number;
  productName: string;
  brand: string;
  variantLabel: string;
  providerId: number;
  providerName: string;
  currentStock: number;
  minStock: number;
  stockWhenTriggered: number;
  minStockRef: number;
  status: 'PENDIENTE' | 'ATENDIDA';
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: { id: number; name: string } | null;
};

export type ProviderDto = {
  id: number;
  razonSocial: string;
  cuit: string;
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type BusinessRuleDto = {
  id: number;
  tipo: 'SINONIMO' | 'JERGA' | 'REGLA';
  termino: string;
  correccion: string;
  activa: boolean;
  createdAt: string;
};

export type DashboardKpisDto = {
  ventasHoy: number;
  recaudacionHoy: number;
  ventasMes: number;
  recaudacionMes: number;
  alertasPendientes: number;
  variantesSinStock: number;
  variantesBajoMinimo: number;
  valorInventarioCosto: number;
  valorInventarioVenta: number;
};

export type SalesReportResponse = {
  resumen: {
    cantidadVentas: number;
    totalGeneral: number;
    totalesPorPago: Record<string, number>;
  };
  items: Array<{
    id: number;
    remito: string;
    fecha: string;
    formaPago: string;
    vendedor: string;
    cantidadItems: number;
    total: number;
  }>;
};

export type ReplenishmentReportResponse = {
  resumen: {
    cantidadVariantes: number;
    costoTotalEstimado: number;
  };
  items: Array<{
    varianteId: number;
    sku: string;
    producto: string;
    marca: string;
    atributo: string;
    proveedorId: number;
    proveedor: string;
    proveedorTelefono: string | null;
    proveedorEmail: string | null;
    stockActual: number;
    stockMinimo: number;
    sugeridoReponer: number;
    costoUnitario: number;
    costoEstimadoReposicion: number;
  }>;
};

export type ValuedInventoryReportResponse = {
  resumen: {
    cantidadVariantes: number;
    valorTotalCosto: number;
    valorTotalVenta: number;
    margenTotalEstimado: number;
  };
  items: Array<{
    varianteId: number;
    sku: string;
    categoria: string;
    producto: string;
    marca: string;
    atributo: string;
    stockActual: number;
    costo: number;
    precioVenta: number;
    valorCosto: number;
    valorVenta: number;
    margenEstimado: number;
  }>;
};

export type BackupMetadataDto = {
  filename: string;
  format: 'json' | 'sql' | 'enc';
  encrypted: boolean;
  sizeBytes: number;
  createdAt: string;
};

export type AdminUserDto = {
  id: number;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type GeneratedResetTokenDto = {
  userId: number;
  username: string;
  resetToken: string;
  expiresInMinutes: number;
  expiresAt: string;
};

export type NotificationDto = {
  id: number;
  titulo: string;
  mensaje: string;
  prioridad: 'INFO' | 'AVISO' | 'URGENTE';
  alcance: 'GLOBAL' | 'INDIVIDUAL';
  destinatario: { id: number; name: string } | null;
  remitente: { id: number; name: string };
  creadoEn: string;
  expiraEn: string | null;
};

export type MyNotificationDto = NotificationDto & {
  leida: boolean;
  leidaEn: string | null;
};

export type SentNotificationDto = NotificationDto & {
  lecturasCount: number;
};

export type CorreoDespachoDto = {
  id: number;
  notificacionId: number | null;
  alcance: 'GLOBAL' | 'INDIVIDUAL' | 'VENDEDORES';
  destinatario: { id: number; name: string } | null;
  destinatariosEmails: string[];
  cantidadDestinatarios: number;
  asunto: string;
  mensaje: string;
  prioridad: 'INFO' | 'AVISO' | 'URGENTE';
  canal: 'SMTP' | 'BUZON_LOCAL';
  estado: 'ENVIADO' | 'GUARDADO_OFFLINE';
  detalleEntrega: string;
  archivoEml: string | null;
  remitente: { id: number; name: string };
  creadoEn: string;
};

export type SendEmployeeEmailBody = {
  asunto: string;
  mensaje: string;
  prioridad: 'INFO' | 'AVISO' | 'URGENTE';
  alcance: 'TODOS' | 'VENDEDORES' | 'INDIVIDUAL';
  destinatarioId?: number | null;
  publicarEnBandeja?: boolean;
  expiraEn?: string | null;
};

export type AuditLogDto = {
  id: number;
  at: string;
  userId: number | null;
  username: string | null;
  role: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  result: 'OK' | 'ERROR' | 'DENEGADO';
  ip: string | null;
  detail: string | null;
};

export type AuditSummaryDto = {
  ultimas24h: {
    loginsExitosos: number;
    loginsFallidos: number;
    accesosDenegados: number;
    ventasRegistradas: number;
    ventasAnuladas: number;
    ajustesStock: number;
    ventasFueraHorario: number;
  };
  alertasSeguridad: Array<{
    codigo: string;
    severidad: 'ALTA' | 'MEDIA' | 'INFO';
    mensaje: string;
    cantidad: number;
  }>;
  ultimosEventos: AuditLogDto[];
  ultimosIngresos?: AuditLogDto[];
};

export type HelpResponseDto = {
  rol: UserRole;
  sistema: {
    nombre: string;
    comprobante: string;
    modoOffline: string;
  };
  atajosTeclado: Array<{ tecla: string; accion: string }>;
  mediosPago: PaymentRulesDto;
  asistenteIA: {
    estrategia: string;
    modeloNube: string;
    modeloLocal: string;
    modeloEmbeddings: string;
    alcance: string;
  };
  secciones: Array<{
    id: string;
    titulo: string;
    rolMinimo: 'TODOS' | 'ADMIN';
    resumen: string;
    pasos: string[];
  }>;
};

export type ApiChatResponse = {
  pregunta: string;
  respuesta: string;
  modo: string | null;
  guardrail_activado: string | null;
  productos: Array<{
    id_producto: number;
    id_variante: number;
    sku: string;
    producto: string;
    medida: string;
    precio_venta: number;
    stock_actual: number;
  }>;
};

export type AssistantMode = 'online' | 'offline';

export type AssistantStatusResponse = {
  mode?: AssistantMode;
  provider: 'groq' | 'ollama' | 'offline';
  groq_configured: boolean;
  groq_in_cooldown: boolean;
  ollama_reachable: boolean;
  groq_model: string;
  ollama_model: string;
  embed_model?: string;
  cached_vectors: number;
};

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    qs.set(key, String(value));
  }
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
}

export function getStoredUser(): SessionUser | null {
  const raw = window.sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function saveSession(user: SessionUser): void {
  window.sessionStorage.removeItem(LEGACY_TOKEN_KEY);
  window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  window.sessionStorage.removeItem(LEGACY_TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const payload = (await res.json().catch(() => ({}))) as {
    error?: string;
    details?: Array<{ path?: string; message?: string }>;
  };

  if (!res.ok) {
    const firstDetail = payload.details?.[0]?.message;
    const msg =
      firstDetail && payload.error
        ? `${payload.error} (${firstDetail})`
        : payload.error || `Error HTTP ${res.status}`;
    throw new Error(msg);
  }

  return payload as T;
}

function sanitizeDownloadFilename(rawName: string, fallback: string): string {
  const base = rawName.split(/[\\/]/).pop()?.trim() ?? '';
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!cleaned || /^\.+$/.test(cleaned) || cleaned.startsWith('.')) {
    return fallback;
  }
  return cleaned;
}

export async function downloadAuthenticatedFile(
  path: string,
  fallbackFilename: string,
): Promise<void> {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'GET',
    credentials: 'include',
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error || `No se pudo descargar (HTTP ${res.status}).`);
  }

  const disposition = res.headers.get('content-disposition') ?? '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = sanitizeDownloadFilename(
    match?.[1] || fallbackFilename,
    fallbackFilename,
  );

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

/* --- Auth --------------------------------------------------------------- */

export async function loginApi(
  identifier: string,
  password: string,
): Promise<{ user: SessionUser }> {
  const res = await requestJson<{ user: SessionUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  saveSession(res.user);
  return res;
}

export async function logoutApi(): Promise<void> {
  try {
    await requestJson('/api/auth/logout', { method: 'POST' });
  } finally {
    clearSession();
  }
}

export async function meApi(): Promise<SessionUser | null> {
  try {
    const res = await requestJson<{ user: SessionUser }>('/api/auth/me');
    saveSession(res.user);
    return res.user;
  } catch {
    clearSession();
    return null;
  }
}

export async function changePasswordApi(
  currentPassword: string,
  newPassword: string,
): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function resetPasswordWithTokenApi(
  token: string,
  newPassword: string,
): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  });
}

/* --- Catálogo ----------------------------------------------------------- */

export async function fetchCatalogApi(): Promise<{
  categories: Array<{ id: string; name: string }>;
  products: Product[];
}> {
  const data = await requestJson<ApiCatalogResponse>('/api/catalogo');
  return {
    categories: data.categories.map((cat) => ({
      id: String(cat.id),
      name: cat.name,
    })),
    products: data.products.map((prod) => ({
      id: String(prod.id),
      code: prod.code,
      name: prod.name,
      brand: prod.brand,
      description: prod.description,
      image: prod.image,
      categoryId: String(prod.categoryId),
      kind: prod.kind,
      variants: prod.variants.map((v) => ({
        id: String(v.id),
        label: v.label,
        order: v.order,
        price: v.price,
        stock: v.stock,
        minStock: v.minStock,
      })),
    })),
  };
}

export async function fetchAdminCatalogApi(params: {
  q?: string;
  categoryId?: number;
  brandId?: number;
  stockState?: 'ok' | 'low' | 'out';
  includeInactive?: boolean;
} = {}): Promise<ApiCatalogResponse> {
  const qs = buildQuery({
    q: params.q,
    categoryId: params.categoryId,
    brandId: params.brandId,
    stockState: params.stockState,
    includeInactive: params.includeInactive ? 'true' : undefined,
  });
  return requestJson<ApiCatalogResponse>(`/api/catalogo${qs}`);
}

export async function fetchCategoriesApi(includeInactive = true): Promise<ApiCategory[]> {
  return requestJson<ApiCategory[]>(
    `/api/categorias${buildQuery({ includeInactive: includeInactive ? 'true' : undefined })}`,
  );
}

export async function createCategoryApi(body: {
  name: string;
  description?: string | null;
}): Promise<ApiCategory> {
  return requestJson<ApiCategory>('/api/categorias', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateCategoryApi(
  id: number,
  body: { name?: string; description?: string | null; active?: boolean },
): Promise<ApiCategory> {
  return requestJson<ApiCategory>(`/api/categorias/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteCategoryApi(id: number): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/categorias/${id}`, { method: 'DELETE' });
}

export async function fetchBrandsApi(includeInactive = true): Promise<ApiBrand[]> {
  return requestJson<ApiBrand[]>(
    `/api/marcas${buildQuery({ includeInactive: includeInactive ? 'true' : undefined })}`,
  );
}

export async function createBrandApi(name: string): Promise<ApiBrand> {
  return requestJson<ApiBrand>('/api/marcas', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export async function updateBrandApi(
  id: number,
  body: { name?: string; active?: boolean },
): Promise<ApiBrand> {
  return requestJson<ApiBrand>(`/api/marcas/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteBrandApi(id: number): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/marcas/${id}`, { method: 'DELETE' });
}

export async function createProductApi(body: {
  code: string;
  name: string;
  categoryId: number;
  brandId: number;
  providerId: number;
  kind: 'measure' | 'option';
  description?: string | null;
  aiDescription?: string | null;
  tags?: string;
}): Promise<ApiAdminProduct> {
  return requestJson<ApiAdminProduct>('/api/productos', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateProductApi(
  id: number,
  body: {
    code?: string;
    name?: string;
    categoryId?: number;
    brandId?: number;
    providerId?: number;
    kind?: 'measure' | 'option';
    description?: string | null;
    aiDescription?: string | null;
    tags?: string;
    active?: boolean;
  },
): Promise<ApiAdminProduct> {
  return requestJson<ApiAdminProduct>(`/api/productos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteProductApi(id: number): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/productos/${id}`, { method: 'DELETE' });
}

export async function createVariantApi(
  productId: number,
  body: {
    sku: string;
    label: string;
    order?: number;
    price: number;
    cost: number;
    stock?: number;
    minStock?: number;
    location?: string;
    tagsExtra?: string;
  },
): Promise<ApiAdminVariant> {
  return requestJson<ApiAdminVariant>(`/api/productos/${productId}/variantes`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateVariantApi(
  id: number,
  body: {
    sku?: string;
    label?: string;
    order?: number;
    price?: number;
    cost?: number;
    minStock?: number;
    location?: string;
    tagsExtra?: string;
    active?: boolean;
  },
): Promise<ApiAdminVariant> {
  return requestJson<ApiAdminVariant>(`/api/variantes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteVariantApi(id: number): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/variantes/${id}`, { method: 'DELETE' });
}

export async function fetchBusinessRulesApi(params: {
  tipo?: 'SINONIMO' | 'JERGA' | 'REGLA';
  includeInactive?: boolean;
} = {}): Promise<BusinessRuleDto[]> {
  return requestJson<BusinessRuleDto[]>(
    `/api/reglas-negocio${buildQuery({
      tipo: params.tipo,
      includeInactive: params.includeInactive ? 'true' : undefined,
    })}`,
  );
}

export async function createBusinessRuleApi(body: {
  tipo: 'SINONIMO' | 'JERGA' | 'REGLA';
  termino: string;
  correccion: string;
}): Promise<BusinessRuleDto> {
  return requestJson<BusinessRuleDto>('/api/reglas-negocio', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateBusinessRuleApi(
  id: number,
  body: {
    tipo?: 'SINONIMO' | 'JERGA' | 'REGLA';
    termino?: string;
    correccion?: string;
    activa?: boolean;
  },
): Promise<BusinessRuleDto> {
  return requestJson<BusinessRuleDto>(`/api/reglas-negocio/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteBusinessRuleApi(id: number): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/reglas-negocio/${id}`, { method: 'DELETE' });
}

/* --- Ventas POS y Caja Interna ------------------------------------------ */

export async function fetchPaymentRulesApi(): Promise<PaymentRulesDto> {
  return requestJson<PaymentRulesDto>('/api/ventas/medios-pago');
}

export async function createSaleApi(input: {
  payment: PaymentMethod;
  installments?: AllowedInstallments;
  amountReceived?: number;
  notes?: string;
  items: Array<{ variantId: string; qty: number }>;
}): Promise<ApiSaleResponse> {
  return requestJson<ApiSaleResponse>('/api/ventas', {
    method: 'POST',
    body: JSON.stringify({
      payment: input.payment,
      ...(input.installments ? { installments: input.installments } : {}),
      ...(input.amountReceived !== undefined ? { amountReceived: input.amountReceived } : {}),
      ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
      items: input.items.map((item) => ({
        variantId: Number(item.variantId),
        qty: item.qty,
      })),
    }),
  });
}

export async function fetchSalesApi(params: {
  from?: string;
  to?: string;
  estado?: 'CONFIRMADA' | 'ANULADA';
  formaPago?: PaymentMethod;
  page?: number;
  limit?: number;
} = {}): Promise<{ items: ApiSaleSummary[]; pagination: PaginationMeta }> {
  return requestJson<{ items: ApiSaleSummary[]; pagination: PaginationMeta }>(
    `/api/ventas${buildQuery(params)}`,
  );
}

export async function fetchSaleByIdApi(id: number): Promise<ApiSaleResponse> {
  return requestJson<ApiSaleResponse>(`/api/ventas/${id}`);
}

export async function cancelSaleApi(id: number): Promise<ApiSaleResponse> {
  return requestJson<ApiSaleResponse>(`/api/ventas/${id}/anular`, {
    method: 'POST',
  });
}

export async function fetchCashCloseApi(params: {
  from?: string;
  to?: string;
} = {}): Promise<CashCloseResponse> {
  return requestJson<CashCloseResponse>(
    `/api/ventas/cierre-caja${buildQuery(params)}`,
  );
}

/* --- Inventario, Alertas y Proveedores ---------------------------------- */

export async function fetchStockMovementsApi(params: {
  varianteId?: number;
  tipo?: 'INGRESO' | 'EGRESO' | 'AJUSTE';
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{ items: StockMovementDto[]; pagination: PaginationMeta }> {
  return requestJson<{ items: StockMovementDto[]; pagination: PaginationMeta }>(
    `/api/stock/movimientos${buildQuery(params)}`,
  );
}

export async function createStockMovementApi(body: {
  variantId: number;
  type: 'INGRESO' | 'EGRESO' | 'AJUSTE';
  qty?: number;
  newStock?: number;
  reason: string;
}): Promise<StockMovementDto> {
  return requestJson<StockMovementDto>('/api/stock/movimientos', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function fetchStockAlertsApi(
  estado?: 'PENDIENTE' | 'ATENDIDA',
): Promise<StockAlertDto[]> {
  return requestJson<StockAlertDto[]>(`/api/alertas${buildQuery({ estado })}`);
}

export async function attendStockAlertApi(id: number): Promise<StockAlertDto> {
  return requestJson<StockAlertDto>(`/api/alertas/${id}/atender`, {
    method: 'PATCH',
  });
}

export async function fetchProvidersApi(params: {
  q?: string;
  includeInactive?: boolean;
} = {}): Promise<ProviderDto[]> {
  return requestJson<ProviderDto[]>(
    `/api/proveedores${buildQuery({
      q: params.q,
      includeInactive: params.includeInactive ? 'true' : undefined,
    })}`,
  );
}

export async function createProviderApi(body: {
  razonSocial: string;
  cuit: string;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
}): Promise<ProviderDto> {
  return requestJson<ProviderDto>('/api/proveedores', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateProviderApi(
  id: number,
  body: {
    razonSocial?: string;
    cuit?: string;
    telefono?: string | null;
    email?: string | null;
    direccion?: string | null;
    active?: boolean;
  },
): Promise<ProviderDto> {
  return requestJson<ProviderDto>(`/api/proveedores/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteProviderApi(id: number): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/proveedores/${id}`, { method: 'DELETE' });
}

/* --- Dashboard y 3 Reportes Oficiales ----------------------------------- */

export async function fetchDashboardApi(): Promise<DashboardKpisDto> {
  return requestJson<DashboardKpisDto>('/api/dashboard');
}

export async function fetchSalesReportApi(params: {
  from?: string;
  to?: string;
  formaPago?: PaymentMethod;
} = {}): Promise<SalesReportResponse> {
  return requestJson<SalesReportResponse>(`/api/reportes/ventas${buildQuery(params)}`);
}

export async function downloadSalesReportApi(
  format: 'csv' | 'xls',
  params: { from?: string; to?: string; formaPago?: PaymentMethod } = {},
): Promise<void> {
  return downloadAuthenticatedFile(
    `/api/reportes/ventas${buildQuery({ ...params, format })}`,
    `reporte-ventas.${format}`,
  );
}

export async function fetchReplenishmentReportApi(params: {
  proveedorId?: number;
} = {}): Promise<ReplenishmentReportResponse> {
  return requestJson<ReplenishmentReportResponse>(
    `/api/reportes/reposicion${buildQuery(params)}`,
  );
}

export async function downloadReplenishmentReportApi(
  format: 'csv' | 'xls',
  params: { proveedorId?: number } = {},
): Promise<void> {
  return downloadAuthenticatedFile(
    `/api/reportes/reposicion${buildQuery({ ...params, format })}`,
    `reporte-reposicion.${format}`,
  );
}

export async function fetchValuedInventoryReportApi(params: {
  categoriaId?: number;
} = {}): Promise<ValuedInventoryReportResponse> {
  return requestJson<ValuedInventoryReportResponse>(
    `/api/reportes/inventario-valorado${buildQuery(params)}`,
  );
}

export async function downloadValuedInventoryReportApi(
  format: 'csv' | 'xls',
  params: { categoriaId?: number } = {},
): Promise<void> {
  return downloadAuthenticatedFile(
    `/api/reportes/inventario-valorado${buildQuery({ ...params, format })}`,
    `reporte-inventario-valorado.${format}`,
  );
}

/* --- Sistema: Backups, Usuarios, Comunicados, Auditoría ----------------- */

export async function fetchBackupsApi(): Promise<BackupMetadataDto[]> {
  return requestJson<BackupMetadataDto[]>('/api/backups');
}

export async function createBackupApi(
  format: 'json' | 'sql' | 'enc',
): Promise<BackupMetadataDto> {
  return requestJson<BackupMetadataDto>(`/api/backups?format=${format}`, {
    method: 'POST',
  });
}

export async function downloadBackupApi(filename: string): Promise<void> {
  return downloadAuthenticatedFile(
    `/api/backups/${encodeURIComponent(filename)}/download`,
    filename,
  );
}

export async function restoreBackupApi(
  filename: string,
): Promise<{ ok: true; filename: string; restoredTables: Record<string, number> }> {
  return requestJson(`/api/backups/${encodeURIComponent(filename)}/restore`, {
    method: 'POST',
    body: JSON.stringify({ confirm: 'RESTAURAR' }),
  });
}

export async function deleteBackupApi(filename: string): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(
    `/api/backups/${encodeURIComponent(filename)}`,
    { method: 'DELETE' },
  );
}

export async function fetchUsersApi(): Promise<AdminUserDto[]> {
  return requestJson<AdminUserDto[]>('/api/usuarios');
}

export async function createUserApi(body: {
  nombre: string;
  username: string;
  email: string;
  password: string;
  rol: UserRole;
}): Promise<AdminUserDto> {
  return requestJson<AdminUserDto>('/api/usuarios', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateUserApi(
  id: number,
  body: { nombre?: string; email?: string; rol?: UserRole; activo?: boolean },
): Promise<AdminUserDto> {
  return requestJson<AdminUserDto>(`/api/usuarios/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function resetUserPasswordDirectApi(
  id: number,
  newPassword: string,
): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/usuarios/${id}/password`, {
    method: 'PATCH',
    body: JSON.stringify({ newPassword }),
  });
}

export async function generateUserResetTokenApi(
  id: number,
): Promise<GeneratedResetTokenDto> {
  return requestJson<GeneratedResetTokenDto>(`/api/usuarios/${id}/reset-token`, {
    method: 'POST',
  });
}

export async function fetchMyNotificationsApi(
  soloNoLeidas = false,
): Promise<{ noLeidas: number; items: MyNotificationDto[] }> {
  return requestJson<{ noLeidas: number; items: MyNotificationDto[] }>(
    `/api/notificaciones/mias${buildQuery({ soloNoLeidas: soloNoLeidas ? 'true' : undefined })}`,
  );
}

export async function markNotificationReadApi(id: number): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/notificaciones/${id}/leer`, {
    method: 'POST',
  });
}

export async function fetchSentNotificationsApi(): Promise<SentNotificationDto[]> {
  return requestJson<SentNotificationDto[]>('/api/notificaciones/enviadas');
}

export async function createNotificationApi(body: {
  titulo: string;
  mensaje: string;
  prioridad: 'INFO' | 'AVISO' | 'URGENTE';
  destinatarioId?: number | null;
  expiraEn?: string | null;
}): Promise<NotificationDto> {
  return requestJson<NotificationDto>('/api/notificaciones', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function deleteNotificationApi(id: number): Promise<{ ok: true }> {
  return requestJson<{ ok: true }>(`/api/notificaciones/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchSentEmailsApi(): Promise<CorreoDespachoDto[]> {
  return requestJson<CorreoDespachoDto[]>('/api/notificaciones/correos');
}

export async function sendEmployeeEmailApi(
  body: SendEmployeeEmailBody,
): Promise<CorreoDespachoDto> {
  return requestJson<CorreoDespachoDto>('/api/notificaciones/correo', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function downloadEmailEmlApi(
  id: number,
  fallbackName = `correo-${id}.eml`,
): Promise<void> {
  return downloadAuthenticatedFile(`/api/notificaciones/correos/${id}/eml`, fallbackName);
}

export async function fetchAuditSummaryApi(): Promise<AuditSummaryDto> {
  return requestJson<AuditSummaryDto>('/api/auditoria/resumen');
}

export async function fetchAuditLogsApi(params: {
  accion?: string;
  resultado?: 'OK' | 'ERROR' | 'DENEGADO';
  usuarioId?: number;
  soloAccesos?: boolean;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{ items: AuditLogDto[]; pagination: PaginationMeta }> {
  return requestJson<{ items: AuditLogDto[]; pagination: PaginationMeta }>(
    `/api/auditoria${buildQuery({
      ...params,
      soloAccesos: params.soloAccesos ? 'true' : undefined,
    })}`,
  );
}

export async function downloadAuditCsvApi(params: {
  accion?: string;
  resultado?: 'OK' | 'ERROR' | 'DENEGADO';
  usuarioId?: number;
  soloAccesos?: boolean;
  from?: string;
  to?: string;
} = {}): Promise<void> {
  return downloadAuthenticatedFile(
    `/api/auditoria${buildQuery({
      ...params,
      soloAccesos: params.soloAccesos ? 'true' : undefined,
      format: 'csv',
      limit: 100,
    })}`,
    params.soloAccesos ? 'logs-ingreso.csv' : 'auditoria-logs.csv',
  );
}

export async function fetchHealthApi(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health');
}

/* --- Asistente IA y Ayuda ----------------------------------------------- */

export async function fetchHelpApi(): Promise<HelpResponseDto> {
  return requestJson<HelpResponseDto>('/api/ayuda');
}

export async function chatApi(
  mensaje: string,
  topK?: number,
  modo?: AssistantMode,
): Promise<ApiChatResponse> {
  return requestJson<ApiChatResponse>('/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      mensaje,
      ...(topK !== undefined ? { topK } : {}),
      ...(modo ? { modo } : {}),
    }),
  });
}

export async function assistantStatusApi(): Promise<AssistantStatusResponse> {
  return requestJson<AssistantStatusResponse>('/api/assistant/status');
}

export async function setAssistantModeApi(
  mode: AssistantMode,
): Promise<AssistantStatusResponse> {
  return requestJson<AssistantStatusResponse>('/api/assistant/mode', {
    method: 'POST',
    body: JSON.stringify({ mode }),
  });
}

export async function refreshAiCacheApi(): Promise<{ ok: true; cached_vectors: number }> {
  return requestJson<{ ok: true; cached_vectors: number }>('/api/cache/refresh', {
    method: 'POST',
  });
}
