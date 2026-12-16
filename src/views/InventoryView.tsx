import { useEffect, useMemo, useState, type FormEvent } from 'react';
import s from './InventoryView.module.css';
import p from '../styles/page.module.css';
import { AppShell } from '../components/AppShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useChrome } from '../app/chrome';
import { categories, type Product, type Variant } from '../data/catalog';
import { signalBug } from '../lib/bug';
import { count, money } from '../lib/format';
import { normalize } from '../lib/search';
import { useStore } from '../store/useStore';
import { alertsOf } from '../store/selectors';
import type { Supplier } from '../store/types';

type InventoryViewProps = {
  initialQuery?: string;
  initialNewProduct?: boolean;
};

type Tab = 'productos' | 'proveedores';
type StatusFilter = 'todos' | 'low' | 'out' | 'archived';

const categoryName = (id: string) =>
  categories.find((category) => category.id === id)?.name ?? 'Sin categoría';

const cloneProduct = (product: Product): Product => ({
  ...product,
  variants: product.variants.map((variant) => ({ ...variant })),
});

function blankProduct(): Product {
  const stamp = Date.now();
  return {
    id: `p-${stamp}`,
    code: '',
    name: '',
    brand: '',
    description: '',
    categoryId: categories[0].id,
    kind: 'measure',
    active: true,
    variants: [
      {
        id: `v-${stamp}-1`,
        label: '',
        order: 1,
        price: 0,
        stock: 0,
        minStock: 0,
      },
    ],
  };
}

function blankSupplier(): Supplier {
  return {
    id: `s-${Date.now()}`,
    name: '',
    contact: '',
    phone: '',
    email: '',
    category: '',
    leadDays: 3,
  };
}

function stateOf(product: Product) {
  const out = product.variants.filter((variant) => variant.stock <= 0).length;
  const low = product.variants.filter(
    (variant) => variant.stock > 0 && variant.stock <= variant.minStock,
  ).length;
  return { out, low };
}

export function InventoryView({
  initialQuery = '',
  initialNewProduct = false,
}: InventoryViewProps) {
  const { state, dispatch } = useStore();
  const chrome = useChrome();

  const [tab, setTab] = useState<Tab>('productos');
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState('todas');
  const [status, setStatus] = useState<StatusFilter>('todos');
  const [editor, setEditor] = useState<{ product: Product | null } | null>(() =>
    initialNewProduct ? { product: null } : null,
  );
  const [supplierEditor, setSupplierEditor] = useState<Supplier | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const activeProducts = state.products.filter((product) => product.active !== false);
  const archived = state.products.filter((product) => product.active === false);
  const alerts = alertsOf(state.products);
  const variantCount = activeProducts.reduce(
    (total, product) => total + product.variants.length,
    0,
  );

  const products = useMemo(() => {
    const terms = normalize(query).trim().split(/\s+/).filter(Boolean);

    return state.products.filter((product) => {
      const isArchived = product.active === false;
      if (status === 'archived') {
        if (!isArchived) return false;
      } else if (isArchived) {
        return false;
      }

      if (category !== 'todas' && product.categoryId !== category) return false;

      if (status === 'low' || status === 'out') {
        const summary = stateOf(product);
        if (status === 'out' && summary.out === 0) return false;
        if (status === 'low' && summary.out + summary.low === 0) return false;
      }

      if (terms.length === 0) return true;

      const haystack = normalize(
        [
          product.name,
          product.code,
          product.brand,
          categoryName(product.categoryId),
          ...product.variants.map((variant) => variant.label),
        ].join(' '),
      );
      return terms.every((term) => haystack.includes(term));
    });
  }, [category, query, state.products, status]);

  const suppliers = useMemo(() => {
    const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return state.suppliers;

    return state.suppliers.filter((supplier) => {
      const haystack = normalize(
        [supplier.name, supplier.contact, supplier.category, supplier.email].join(' '),
      );
      return terms.every((term) => haystack.includes(term));
    });
  }, [query, state.suppliers]);

  function saveProduct(product: Product) {
    dispatch({ type: 'product/save', product, user: chrome.user.name });
    setNotice(
      state.products.some((item) => item.id === product.id)
        ? 'Producto actualizado. Los cambios de stock quedaron en movimientos.'
        : 'Producto creado con su primera variante.',
    );
    signalBug('happy', 'Stock al día', 1800);
    setEditor(null);
  }

  function archiveProduct(productId: string) {
    dispatch({ type: 'product/archive', productId, user: chrome.user.name });
    setNotice('Producto dado de baja. Se conserva en el historial de ventas.');
    signalBug('happy', 'Baja registrada', 1800);
    setEditor(null);
  }

  function reactivateProduct(product: Product) {
    dispatch({
      type: 'product/save',
      product: { ...product, active: true },
      user: chrome.user.name,
    });
    setNotice('Producto reactivado.');
    signalBug('happy', 'Producto activo', 1800);
  }

  function saveSupplier(supplier: Supplier) {
    dispatch({ type: 'supplier/save', supplier });
    setNotice(
      state.suppliers.some((item) => item.id === supplier.id)
        ? 'Proveedor actualizado.'
        : 'Proveedor agregado.',
    );
    signalBug('happy', undefined, 1500);
    setSupplierEditor(null);
  }

  const guide = (
    <>
      <strong>{count(activeProducts.length)}</strong> productos ·{' '}
      <strong>{count(variantCount)}</strong> variantes ·{' '}
      <strong>{count(alerts.length)}</strong> alertas
    </>
  );

  return (
    <AppShell section="Inventario" guide={guide}>
      <div className={p.page}>
        <div className={p.inner}>
          <header className={p.head}>
            <div className={p.headText}>
              <p className={p.kicker}>Catálogo · CU-04</p>
              <h1 className={p.title}>Inventario</h1>
              <p className={p.lead}>
                Productos y variantes con precio, stock y mínimo. Cada ajuste deja un
                movimiento; la baja es lógica para no romper el historial de ventas.
              </p>
            </div>
            <div className={p.actions}>
              {tab === 'productos' ? (
                <button
                  type="button"
                  className={p.button}
                  onClick={() => setEditor({ product: null })}
                >
                  Nuevo producto
                </button>
              ) : (
                <button
                  type="button"
                  className={p.button}
                  onClick={() => setSupplierEditor(blankSupplier())}
                >
                  Nuevo proveedor
                </button>
              )}
            </div>
          </header>

          <div className={s.tabs} role="tablist" aria-label="Secciones de inventario">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'productos'}
              className={s.tab}
              data-active={tab === 'productos'}
              onClick={() => setTab('productos')}
            >
              Productos <span className={s.tabCount}>{count(activeProducts.length)}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'proveedores'}
              className={s.tab}
              data-active={tab === 'proveedores'}
              onClick={() => setTab('proveedores')}
            >
              Proveedores <span className={s.tabCount}>{count(state.suppliers.length)}</span>
            </button>
          </div>

          {notice && (
            <p className={p.notice} role="status">
              {notice}
            </p>
          )}

          {tab === 'productos' ? (
            <>
              <div className={p.toolbar}>
                <input
                  type="search"
                  className={p.search}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar por nombre, código, marca o medida"
                  aria-label="Buscar productos"
                  spellCheck={false}
                />
                <select
                  className={p.select}
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  aria-label="Filtrar por categoría"
                >
                  <option value="todas">Todas las categorías</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <select
                  className={p.select}
                  value={status}
                  onChange={(event) => setStatus(event.target.value as StatusFilter)}
                  aria-label="Filtrar por estado"
                >
                  <option value="todos">Activos</option>
                  <option value="low">Bajo mínimo</option>
                  <option value="out">Sin stock</option>
                  <option value="archived">Archivados ({count(archived.length)})</option>
                </select>
                <span className={s.resultCount}>{count(products.length)} resultados</span>
              </div>

              <section className={`${p.panel} ${p.section}`} aria-label="Listado de productos">
                {products.length === 0 ? (
                  <div className={p.empty}>
                    <p className={p.emptyTitle}>Sin productos para ese filtro</p>
                    <p className={p.emptyText}>
                      Probá con otra búsqueda o quitá el filtro de estado.
                    </p>
                  </div>
                ) : (
                  <div className={p.tableWrap}>
                    <table className={p.table}>
                      <thead>
                        <tr>
                          <th scope="col">Código</th>
                          <th scope="col">Producto</th>
                          <th scope="col">Categoría</th>
                          <th scope="col" className={p.num}>
                            Variantes
                          </th>
                          <th scope="col" className={p.num}>
                            Stock
                          </th>
                          <th scope="col" className={p.num}>
                            Precio
                          </th>
                          <th scope="col">Estado</th>
                          <th scope="col" />
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((product) => {
                          const summary = stateOf(product);
                          const units = product.variants.reduce(
                            (total, variant) => total + variant.stock,
                            0,
                          );
                          const prices = product.variants.map((variant) => variant.price);
                          const minPrice = Math.min(...prices);
                          const maxPrice = Math.max(...prices);
                          const archivedRow = product.active === false;

                          return (
                            <tr
                              key={product.id}
                              data-clickable="true"
                              tabIndex={0}
                              onClick={() => setEditor({ product: cloneProduct(product) })}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  setEditor({ product: cloneProduct(product) });
                                }
                              }}
                            >
                              <td className={p.mono}>{product.code}</td>
                              <td>
                                <span className={s.productName}>{product.name}</span>
                                <span className={s.productBrand}>{product.brand}</span>
                              </td>
                              <td className={p.muted}>{categoryName(product.categoryId)}</td>
                              <td className={p.num}>{count(product.variants.length)}</td>
                              <td className={p.num}>{count(units)}</td>
                              <td className={p.num}>
                                {money(minPrice)}
                                {maxPrice > minPrice && (
                                  <span className={s.priceRange}> – {money(maxPrice)}</span>
                                )}
                              </td>
                              <td>
                                <span className={s.stateCell}>
                                  {archivedRow && <span className={p.tag}>archivado</span>}
                                  {summary.out > 0 && (
                                    <span className={p.tag} data-state="danger">
                                      {count(summary.out)} sin stock
                                    </span>
                                  )}
                                  {summary.low > 0 && (
                                    <span className={p.tag} data-state="warn">
                                      {count(summary.low)} bajo mínimo
                                    </span>
                                  )}
                                  {!archivedRow && summary.out + summary.low === 0 && (
                                    <span className={p.tag} data-state="ok">
                                      en stock
                                    </span>
                                  )}
                                </span>
                              </td>
                              <td className={p.num}>
                                {archivedRow ? (
                                  <button
                                    type="button"
                                    className={s.rowAction}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      reactivateProduct(product);
                                    }}
                                  >
                                    Reactivar
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className={s.rowAction}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setEditor({ product: cloneProduct(product) });
                                    }}
                                  >
                                    Editar
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <p className={p.lead}>
                D-10 sigue como propuesta: proveedores vive en esta misma pantalla.
                D-12 (mínimo por variante) se usa tal como está en el diagrama de clases.
              </p>
            </>
          ) : (
            <>
              <div className={p.toolbar}>
                <input
                  type="search"
                  className={p.search}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar proveedor, contacto o rubro"
                  aria-label="Buscar proveedores"
                  spellCheck={false}
                />
                <span className={s.resultCount}>{count(suppliers.length)} resultados</span>
              </div>

              <section className={`${p.panel} ${p.section}`} aria-label="Listado de proveedores">
                {suppliers.length === 0 ? (
                  <div className={p.empty}>
                    <p className={p.emptyTitle}>Sin proveedores</p>
                    <p className={p.emptyText}>Probá con otra búsqueda.</p>
                  </div>
                ) : (
                  <div className={p.tableWrap}>
                    <table className={p.table}>
                      <thead>
                        <tr>
                          <th scope="col">Proveedor</th>
                          <th scope="col">Contacto</th>
                          <th scope="col">Teléfono</th>
                          <th scope="col">Rubro</th>
                          <th scope="col" className={p.num}>
                            Entrega
                          </th>
                          <th scope="col" />
                        </tr>
                      </thead>
                      <tbody>
                        {suppliers.map((supplier) => (
                          <tr key={supplier.id}>
                            <td>
                              <span className={s.productName}>{supplier.name}</span>
                              <span className={s.productBrand}>{supplier.email}</span>
                            </td>
                            <td>{supplier.contact}</td>
                            <td className={p.mono}>{supplier.phone}</td>
                            <td className={p.muted}>{supplier.category}</td>
                            <td className={p.num}>{supplier.leadDays} días</td>
                            <td className={p.num}>
                              <button
                                type="button"
                                className={s.rowAction}
                                onClick={() => setSupplierEditor({ ...supplier })}
                              >
                                Editar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      {editor && (
        <ProductEditor
          key={editor.product?.id ?? 'new'}
          product={editor.product}
          existingCodes={state.products
            .filter((product) => product.id !== editor.product?.id)
            .map((product) => product.code.toUpperCase())}
          onClose={() => setEditor(null)}
          onSave={saveProduct}
          onArchive={archiveProduct}
        />
      )}

      {supplierEditor && (
        <SupplierEditor
          key={supplierEditor.id}
          supplier={supplierEditor}
          isNew={!state.suppliers.some((item) => item.id === supplierEditor.id)}
          onClose={() => setSupplierEditor(null)}
          onSave={saveSupplier}
        />
      )}
    </AppShell>
  );
}

/* --- Ficha de producto -------------------------------------------------- */

type ProductEditorProps = {
  product: Product | null;
  existingCodes: string[];
  onClose: () => void;
  onSave: (product: Product) => void;
  onArchive: (productId: string) => void;
};

function ProductEditor({
  product,
  existingCodes,
  onClose,
  onSave,
  onArchive,
}: ProductEditorProps) {
  const [draft, setDraft] = useState<Product>(() =>
    product ? cloneProduct(product) : blankProduct(),
  );
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  function updateVariant(id: string, patch: Partial<Variant>) {
    setDraft((current) => ({
      ...current,
      variants: current.variants.map((variant) =>
        variant.id === id ? { ...variant, ...patch } : variant,
      ),
    }));
  }

  function addVariant() {
    setDraft((current) => {
      const maxOrder = current.variants.reduce(
        (max, variant) => Math.max(max, variant.order),
        0,
      );
      return {
        ...current,
        variants: [
          ...current.variants,
          {
            id: `v-${current.id}-${Date.now()}-${current.variants.length + 1}`,
            label: '',
            order: maxOrder + 1,
            price: 0,
            stock: 0,
            minStock: 0,
          },
        ],
      };
    });
  }

  function removeVariant(id: string) {
    setDraft((current) =>
      current.variants.length <= 1
        ? current
        : {
            ...current,
            variants: current.variants.filter((variant) => variant.id !== id),
          },
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = draft.code.trim().toUpperCase();
    const name = draft.name.trim();

    if (!name) {
      setError('El producto necesita un nombre.');
      return;
    }
    if (!code) {
      setError('El código es obligatorio: es la forma de buscarlo en el mostrador.');
      return;
    }
    if (existingCodes.includes(code)) {
      setError(`Ya existe otro producto con el código ${code}.`);
      return;
    }
    if (draft.variants.some((variant) => !variant.label.trim())) {
      setError('Todas las variantes necesitan una medida o presentación.');
      return;
    }
    const labels = draft.variants.map((variant) =>
      normalize(variant.label.trim()),
    );
    if (new Set(labels).size !== labels.length) {
      setError('Hay dos variantes con la misma medida. Unificá o diferenciá la etiqueta.');
      return;
    }

    onSave({
      ...draft,
      name,
      code,
      brand: draft.brand.trim() || 'Genérica',
      description: draft.description.trim(),
      variants: draft.variants.map((variant) => ({
        ...variant,
        label: variant.label.trim(),
        price: Math.max(0, variant.price),
        stock: Math.max(0, Math.trunc(variant.stock)),
        minStock: Math.max(0, Math.trunc(variant.minStock)),
      })),
    });
  }

  const archived = product?.active === false;

  return (
    <div className={p.backdrop} role="presentation">
      <div
        className={`${p.dialog} ${p.dialogWide}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
      >
        <header className={p.dialogHead}>
          <div>
            <p className={p.kicker}>{product ? 'Ficha de producto' : 'Alta de producto'}</p>
            <h2 className={p.dialogTitle} id="product-editor-title">
              {product ? product.name || 'Producto sin nombre' : 'Nuevo producto'}
            </h2>
            <p className={p.dialogText}>
              El stock y el mínimo viven en la variante. Los cambios de stock generan un
              movimiento con tu usuario.
            </p>
          </div>
          <button type="button" className={p.close} onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>

        <form onSubmit={onSubmit}>
          <div className={p.dialogBody}>
            {archived && (
              <p className={p.notice} data-tone="warn">
                Este producto está archivado. Guardar no lo reactiva: usá “Reactivar” en
                el listado.
              </p>
            )}

            <div className={p.formGrid}>
              <label className={`${p.field} ${p.fieldWide}`}>
                <span className={p.label}>Nombre</span>
                <input
                  className={p.input}
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, name: event.target.value }))
                  }
                  autoFocus
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Código</span>
                <input
                  className={p.input}
                  value={draft.code}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, code: event.target.value }))
                  }
                  spellCheck={false}
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Marca</span>
                <input
                  className={p.input}
                  value={draft.brand}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, brand: event.target.value }))
                  }
                  placeholder="Genérica"
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Categoría</span>
                <select
                  className={p.select}
                  value={draft.categoryId}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, categoryId: event.target.value }))
                  }
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className={p.field}>
                <span className={p.label}>Tipo de variante</span>
                <select
                  className={p.select}
                  value={draft.kind}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      kind: event.target.value as Product['kind'],
                    }))
                  }
                >
                  <option value="measure">Medida ordenable</option>
                  <option value="option">Atributo sin orden</option>
                </select>
              </label>

              <label className={`${p.field} ${p.fieldWide}`}>
                <span className={p.label}>Descripción para el asistente (D-25)</span>
                <textarea
                  className={p.textarea}
                  value={draft.description}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder="Uso, material y presentación. No se muestra en el mostrador."
                />
              </label>
            </div>

            <section className={s.variantBlock} aria-labelledby="variants-title">
              <div className={s.variantHead}>
                <div>
                  <h3 className={s.variantTitle} id="variants-title">
                    Variantes
                  </h3>
                  <p className={s.variantNote}>
                    La medida se muestra en el POS; el stock se descuenta por variante.
                  </p>
                </div>
                <button type="button" className={p.ghost} onClick={addVariant}>
                  Agregar variante
                </button>
              </div>

              <div className={s.variantScroll}>
                <div className={`${s.variantRow} ${s.variantHeader}`} aria-hidden="true">
                  <span>Medida</span>
                  <span>Precio</span>
                  <span>Stock</span>
                  <span>Mínimo</span>
                  <span />
                </div>

                {draft.variants.map((variant, index) => (
                  <div className={s.variantRow} key={variant.id}>
                    <input
                      className={p.input}
                      value={variant.label}
                      onChange={(event) => updateVariant(variant.id, { label: event.target.value })}
                      aria-label={`Medida o presentación de la variante ${index + 1}`}
                      placeholder='Ej.: 2" o 500 ml'
                    />
                    <input
                      className={p.input}
                      type="number"
                      min="0"
                      step="0.01"
                      value={variant.price}
                      onChange={(event) =>
                        updateVariant(variant.id, { price: Number(event.target.value) })
                      }
                      aria-label={`Precio de la variante ${index + 1}`}
                    />
                    <input
                      className={p.input}
                      type="number"
                      min="0"
                      step="1"
                      value={variant.stock}
                      onChange={(event) =>
                        updateVariant(variant.id, {
                          stock: Number.parseInt(event.target.value, 10) || 0,
                        })
                      }
                      aria-label={`Stock de la variante ${index + 1}`}
                    />
                    <input
                      className={p.input}
                      type="number"
                      min="0"
                      step="1"
                      value={variant.minStock}
                      onChange={(event) =>
                        updateVariant(variant.id, {
                          minStock: Number.parseInt(event.target.value, 10) || 0,
                        })
                      }
                      aria-label={`Stock mínimo de la variante ${index + 1}`}
                    />
                    <button
                      type="button"
                      className={s.removeVariant}
                      onClick={() => removeVariant(variant.id)}
                      disabled={draft.variants.length <= 1}
                      aria-label={`Quitar la variante ${index + 1}`}
                      title="Quitar variante"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {error && (
              <p className={p.notice} data-tone="error" role="alert">
                {error}
              </p>
            )}
          </div>

          <footer className={`${p.dialogFoot} ${s.dialogFoot}`}>
            <div>
              {product && !archived && (
                <button
                  type="button"
                  className={`${p.ghost} ${p.danger}`}
                  onClick={() => setConfirming(true)}
                >
                  Dar de baja
                </button>
              )}
            </div>
            <div className={s.footRight}>
              <button type="button" className={p.ghost} onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className={p.button}>
                Guardar
              </button>
            </div>
          </footer>
        </form>

        {confirming && product && (
          <ConfirmDialog
            title={`Dar de baja ${product.name}`}
            text="El producto deja de aparecer en el POS y en las alertas. Las ventas y los movimientos anteriores se conservan."
            confirmLabel="Dar de baja"
            tone="danger"
            onCancel={() => setConfirming(false)}
            onConfirm={() => onArchive(product.id)}
          />
        )}
      </div>
    </div>
  );
}

/* --- Ficha de proveedor ------------------------------------------------- */

type SupplierEditorProps = {
  supplier: Supplier;
  isNew: boolean;
  onClose: () => void;
  onSave: (supplier: Supplier) => void;
};

function SupplierEditor({ supplier, isNew, onClose, onSave }: SupplierEditorProps) {
  const [draft, setDraft] = useState<Supplier>({ ...supplier });
  const [error, setError] = useState('');

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim()) {
      setError('El proveedor necesita un nombre.');
      return;
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      contact: draft.contact.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      category: draft.category.trim(),
      leadDays: Math.max(0, Math.trunc(draft.leadDays)),
    });
  }

  return (
    <div className={p.backdrop} role="presentation">
      <div className={p.dialog} role="dialog" aria-modal="true" aria-labelledby="supplier-title">
        <header className={p.dialogHead}>
          <div>
            <p className={p.kicker}>{isNew ? 'Alta de proveedor' : 'Ficha de proveedor'}</p>
            <h2 className={p.dialogTitle} id="supplier-title">
              {isNew ? 'Nuevo proveedor' : draft.name}
            </h2>
            <p className={p.dialogText}>
              D-10 es una propuesta: por ahora proveedores se administra dentro de
              Inventario, no como módulo aparte.
            </p>
          </div>
          <button type="button" className={p.close} onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>

        <form onSubmit={onSubmit}>
          <div className={p.dialogBody}>
            <div className={p.formGrid}>
              <label className={`${p.field} ${p.fieldWide}`}>
                <span className={p.label}>Nombre</span>
                <input
                  className={p.input}
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, name: event.target.value }))
                  }
                  autoFocus
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Contacto</span>
                <input
                  className={p.input}
                  value={draft.contact}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, contact: event.target.value }))
                  }
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Teléfono</span>
                <input
                  className={p.input}
                  value={draft.phone}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, phone: event.target.value }))
                  }
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Correo</span>
                <input
                  className={p.input}
                  type="email"
                  value={draft.email}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Rubro</span>
                <input
                  className={p.input}
                  value={draft.category}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, category: event.target.value }))
                  }
                />
              </label>

              <label className={p.field}>
                <span className={p.label}>Días de entrega</span>
                <input
                  className={p.input}
                  type="number"
                  min="0"
                  step="1"
                  value={draft.leadDays}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      leadDays: Number.parseInt(event.target.value, 10) || 0,
                    }))
                  }
                />
              </label>
            </div>

            {error && (
              <p className={p.notice} data-tone="error" role="alert">
                {error}
              </p>
            )}
          </div>

          <footer className={p.dialogFoot}>
            <button type="button" className={p.ghost} onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className={p.button}>
              Guardar
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
