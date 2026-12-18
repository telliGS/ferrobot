import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createBrandApi,
  createBusinessRuleApi,
  createCategoryApi,
  createProductApi,
  createVariantApi,
  deleteBrandApi,
  deleteBusinessRuleApi,
  deleteCategoryApi,
  deleteProductApi,
  deleteVariantApi,
  fetchAdminCatalogApi,
  fetchBrandsApi,
  fetchBusinessRulesApi,
  fetchCategoriesApi,
  fetchProvidersApi,
  refreshAiCacheApi,
  updateBrandApi,
  updateBusinessRuleApi,
  updateCategoryApi,
  updateProductApi,
  updateVariantApi,
  type ApiAdminProduct,
  type ApiAdminVariant,
  type ApiBrand,
  type ApiCategory,
  type BusinessRuleDto,
  type ProviderDto,
} from '../lib/api';
import { count, money } from '../lib/format';
import a from '../styles/admin.module.css';

type CatalogTab = 'productos' | 'categorias' | 'marcas' | 'reglas';

type ProductFormState = {
  code: string;
  name: string;
  categoryId: string;
  brandId: string;
  providerId: string;
  kind: 'measure' | 'option';
  description: string;
  aiDescription: string;
  tags: string;
};

type VariantFormState = {
  sku: string;
  label: string;
  order: string;
  price: string;
  cost: string;
  stock: string;
  minStock: string;
  location: string;
  tagsExtra: string;
};

const EMPTY_PRODUCT_FORM: ProductFormState = {
  code: '',
  name: '',
  categoryId: '',
  brandId: '',
  providerId: '',
  kind: 'measure',
  description: '',
  aiDescription: '',
  tags: '',
};

const EMPTY_VARIANT_FORM: VariantFormState = {
  sku: '',
  label: '',
  order: '0',
  price: '',
  cost: '',
  stock: '0',
  minStock: '5',
  location: 'Sin asignar',
  tagsExtra: '',
};

type CatalogoViewProps = {
  initialTab?: CatalogTab;
};

export function CatalogoView({ initialTab = 'productos' }: CatalogoViewProps = {}) {
  const [tab, setTab] = useState<CatalogTab>(initialTab);
  const [products, setProducts] = useState<ApiAdminProduct[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [brands, setBrands] = useState<ApiBrand[]>([]);
  const [providers, setProviders] = useState<ProviderDto[]>([]);
  const [rules, setRules] = useState<BusinessRuleDto[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Filtros catálogo
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [includeInactive, setIncludeInactive] = useState(true);

  // Selección y formularios de producto/variante
  const [selectedProductId, setSelectedProductId] = useState<number | 'new' | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [editingVariantId, setEditingVariantId] = useState<number | 'new' | null>(null);
  const [variantForm, setVariantForm] = useState<VariantFormState>(EMPTY_VARIANT_FORM);

  // Formularios Categorías / Marcas / Reglas IA
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [brandName, setBrandName] = useState('');
  const [ruleType, setRuleType] = useState<'SINONIMO' | 'JERGA' | 'REGLA'>('SINONIMO');
  const [ruleTerm, setRuleTerm] = useState('');
  const [ruleFix, setRuleFix] = useState('');

  async function loadAll(showInactive = includeInactive) {
    setError(null);
    try {
      const [catData, allCats, allBrands, allProvs, allRules] = await Promise.all([
        fetchAdminCatalogApi({ includeInactive: showInactive }),
        fetchCategoriesApi(true),
        fetchBrandsApi(true),
        fetchProvidersApi({ includeInactive: true }),
        fetchBusinessRulesApi({ includeInactive: true }),
      ]);
      setProducts(catData.products);
      setCategories(allCats);
      setBrands(allBrands);
      setProviders(allProvs);
      setRules(allRules);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchAdminCatalogApi({ includeInactive: true }),
      fetchCategoriesApi(true),
      fetchBrandsApi(true),
      fetchProvidersApi({ includeInactive: true }),
      fetchBusinessRulesApi({ includeInactive: true }),
    ])
      .then(([catData, allCats, allBrands, allProvs, allRules]) => {
        if (cancelled) return;
        setProducts(catData.products);
        setCategories(allCats);
        setBrands(allBrands);
        setProviders(allProvs);
        setRules(allRules);
        if (catData.products[0]) {
          const first = catData.products[0];
          setSelectedProductId(first.id);
          setProductForm({
            code: first.code,
            name: first.name,
            categoryId: String(first.categoryId),
            brandId: String(first.brandId),
            providerId: String(first.providerId),
            kind: first.kind,
            description: first.description,
            aiDescription: first.aiDescription ?? '',
            tags: first.tags,
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterCat && String(p.categoryId) !== filterCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q) || v.label.toLowerCase().includes(q))
      );
    });
  }, [filterCat, products, search]);

  const selectedProduct = useMemo(
    () =>
      typeof selectedProductId === 'number'
        ? products.find((p) => p.id === selectedProductId) ?? null
        : null,
    [products, selectedProductId],
  );

  function selectProduct(prod: ApiAdminProduct) {
    setSelectedProductId(prod.id);
    setEditingVariantId(null);
    setProductForm({
      code: prod.code,
      name: prod.name,
      categoryId: String(prod.categoryId),
      brandId: String(prod.brandId),
      providerId: String(prod.providerId),
      kind: prod.kind,
      description: prod.description,
      aiDescription: prod.aiDescription ?? '',
      tags: prod.tags,
    });
  }

  function startNewProduct() {
    setSelectedProductId('new');
    setEditingVariantId(null);
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      categoryId: String(categories.find((c) => c.active)?.id ?? ''),
      brandId: String(brands.find((b) => b.active)?.id ?? ''),
      providerId: String(providers.find((p) => p.active)?.id ?? ''),
    });
  }

  function startEditVariant(variant: ApiAdminVariant) {
    setEditingVariantId(variant.id);
    setVariantForm({
      sku: variant.sku,
      label: variant.label,
      order: String(variant.order),
      price: String(variant.price),
      cost: String(variant.cost ?? 0),
      stock: String(variant.stock),
      minStock: String(variant.minStock),
      location: variant.location,
      tagsExtra: variant.tagsExtra,
    });
  }

  async function handleSaveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        code: productForm.code.trim(),
        name: productForm.name.trim(),
        categoryId: Number(productForm.categoryId),
        brandId: Number(productForm.brandId),
        providerId: Number(productForm.providerId),
        kind: productForm.kind,
        description: productForm.description.trim() || null,
        aiDescription: productForm.aiDescription.trim() || null,
        tags: productForm.tags.trim(),
      };
      if (selectedProductId === 'new') {
        const created = await createProductApi(payload);
        await loadAll();
        selectProduct(created);
        setNotice(`Producto ${created.code} creado. Ahora podés agregar sus variantes.`);
      } else if (typeof selectedProductId === 'number') {
        const updated = await updateProductApi(selectedProductId, payload);
        await loadAll();
        selectProduct(updated);
        setNotice(`Producto ${updated.code} actualizado.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleProductActive(prod: ApiAdminProduct) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      if (prod.active) {
        await deleteProductApi(prod.id);
        setNotice(`Producto ${prod.code} dado de baja lógica.`);
      } else {
        await updateProductApi(prod.id, { active: true });
        setNotice(`Producto ${prod.code} reactivado.`);
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado del producto.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveVariant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProduct) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      if (editingVariantId === 'new') {
        await createVariantApi(selectedProduct.id, {
          sku: variantForm.sku.trim(),
          label: variantForm.label.trim(),
          order: Number(variantForm.order) || 0,
          price: Number(variantForm.price),
          cost: Number(variantForm.cost),
          stock: Number(variantForm.stock) || 0,
          minStock: Number(variantForm.minStock) || 0,
          location: variantForm.location.trim() || 'Sin asignar',
          tagsExtra: variantForm.tagsExtra.trim(),
        });
        setNotice(`Variante ${variantForm.sku.toUpperCase()} agregada.`);
      } else if (typeof editingVariantId === 'number') {
        await updateVariantApi(editingVariantId, {
          sku: variantForm.sku.trim(),
          label: variantForm.label.trim(),
          order: Number(variantForm.order) || 0,
          price: Number(variantForm.price),
          cost: Number(variantForm.cost),
          minStock: Number(variantForm.minStock) || 0,
          location: variantForm.location.trim() || 'Sin asignar',
          tagsExtra: variantForm.tagsExtra.trim(),
        });
        setNotice(`Variante ${variantForm.sku.toUpperCase()} actualizada.`);
      }
      setEditingVariantId(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la variante.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVariantActive(v: ApiAdminVariant) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      if (v.active) {
        await deleteVariantApi(v.id);
        setNotice(`Variante ${v.sku} dada de baja lógica.`);
      } else {
        await updateVariantApi(v.id, { active: true });
        setNotice(`Variante ${v.sku} reactivada.`);
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado de la variante.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRefreshAiCache() {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await refreshAiCacheApi();
      setNotice(`Caché vectorial de Ferrobot actualizada (${res.cached_vectors} vectores).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo refrescar la caché IA.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!catName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createCategoryApi({ name: catName.trim(), description: catDesc.trim() || null });
      setCatName('');
      setCatDesc('');
      setNotice('Categoría creada.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la categoría.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateBrand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!brandName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createBrandApi(brandName.trim());
      setBrandName('');
      setNotice('Marca creada.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la marca.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ruleTerm.trim() || !ruleFix.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createBusinessRuleApi({
        tipo: ruleType,
        termino: ruleTerm.trim(),
        correccion: ruleFix.trim(),
      });
      setRuleTerm('');
      setRuleFix('');
      setNotice('Regla de negocio IA creada.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la regla.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={a.page}>
      <nav className={a.subnav} aria-label="Subsecciones de catálogo">
        <div className={a.subnavTabs}>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'productos'}
            onClick={() => setTab('productos')}
          >
            Productos y Variantes ({products.length})
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'categorias'}
            onClick={() => setTab('categorias')}
          >
            Categorías ({categories.length})
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'marcas'}
            onClick={() => setTab('marcas')}
          >
            Marcas ({brands.length})
          </button>
          <button
            type="button"
            className={a.subtab}
            data-active={tab === 'reglas'}
            onClick={() => setTab('reglas')}
          >
            Reglas IA ({rules.length})
          </button>
        </div>

        <button
          type="button"
          className={`${a.btnGhost} ${a.btnSmall}`}
          disabled={saving}
          onClick={() => void handleRefreshAiCache()}
        >
          Refrescar caché IA
        </button>
      </nav>

      {error && (
        <div style={{ padding: '8px 16px 0' }}>
          <p className={a.bannerError}>{error}</p>
        </div>
      )}
      {notice && (
        <div style={{ padding: '8px 16px 0' }}>
          <p className={a.bannerOk}>{notice}</p>
        </div>
      )}

      {tab === 'productos' && (
        <div className={a.split}>
          <section className={a.paneLeft} aria-label="Listado de productos">
            <div className={a.toolbar}>
              <input
                type="search"
                className={a.input}
                style={{ flex: 1 }}
                placeholder="Buscar producto, código o SKU…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                type="button"
                className={`${a.btnPrimary} ${a.btnSmall}`}
                onClick={startNewProduct}
              >
                + Producto
              </button>
            </div>
            <div className={a.toolbar}>
              <select
                className={a.select}
                style={{ flex: 1 }}
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
              >
                <option value="">Todas las categorías</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <label className={a.checkboxRow}>
                <input
                  type="checkbox"
                  checked={includeInactive}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setIncludeInactive(next);
                    void loadAll(next);
                  }}
                />
                Inactivos
              </label>
            </div>

            <div className={a.paneList}>
              {loading ? (
                <p className={a.empty}>Cargando catálogo…</p>
              ) : filteredProducts.length === 0 ? (
                <p className={a.empty}>Sin productos para los filtros aplicados.</p>
              ) : (
                filteredProducts.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    className={`${a.listItem} ${!prod.active ? a.inactiveRow : ''}`}
                    data-active={selectedProductId === prod.id}
                    onClick={() => selectProduct(prod)}
                  >
                    <div className={a.toolbarInline}>
                      <span className={a.mono}>{prod.code}</span>
                      <span className={a.sectionMeta}>{prod.brand}</span>
                      {!prod.active && (
                        <span className={a.badge} data-tone="danger">
                          Baja
                        </span>
                      )}
                    </div>
                    <strong>{prod.name}</strong>
                    <span className={a.sectionMeta}>
                      {prod.category} · {prod.variants.length} variante(s)
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className={a.paneRight} aria-label="Detalle del producto y variantes">
            {selectedProductId === null ? (
              <p className={a.empty}>
                Seleccioná un producto de la lista o presioná <strong>+ Producto</strong> para dar de alta uno nuevo.
              </p>
            ) : (
              <>
                <form className={a.section} onSubmit={handleSaveProduct}>
                  <header className={a.sectionHead}>
                    <h2 className={a.sectionTitle}>
                      {selectedProductId === 'new'
                        ? 'Alta de producto'
                        : `Editar producto · ${selectedProduct?.code ?? ''}`}
                    </h2>
                    {selectedProduct && (
                      <button
                        type="button"
                        className={`${selectedProduct.active ? a.btnDanger : a.btnGhost} ${a.btnSmall}`}
                        disabled={saving}
                        onClick={() => void handleToggleProductActive(selectedProduct)}
                      >
                        {selectedProduct.active ? 'Dar de baja lógica' : 'Reactivar producto'}
                      </button>
                    )}
                  </header>

                  <div className={a.sectionBody}>
                    <div className={a.formGrid}>
                      <div className={a.field}>
                        <label className={a.label} htmlFor="prod-code">
                          Código base
                        </label>
                        <input
                          id="prod-code"
                          className={a.input}
                          required
                          value={productForm.code}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, code: e.target.value }))
                          }
                        />
                      </div>
                      <div className={a.field}>
                        <label className={a.label} htmlFor="prod-name">
                          Nombre
                        </label>
                        <input
                          id="prod-name"
                          className={a.input}
                          required
                          value={productForm.name}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, name: e.target.value }))
                          }
                        />
                      </div>
                      <div className={a.field}>
                        <label className={a.label} htmlFor="prod-cat">
                          Categoría
                        </label>
                        <select
                          id="prod-cat"
                          className={a.select}
                          required
                          value={productForm.categoryId}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, categoryId: e.target.value }))
                          }
                        >
                          <option value="">Seleccionar…</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={a.field}>
                        <label className={a.label} htmlFor="prod-brand">
                          Marca
                        </label>
                        <select
                          id="prod-brand"
                          className={a.select}
                          required
                          value={productForm.brandId}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, brandId: e.target.value }))
                          }
                        >
                          <option value="">Seleccionar…</option>
                          {brands.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={a.field}>
                        <label className={a.label} htmlFor="prod-prov">
                          Proveedor
                        </label>
                        <select
                          id="prod-prov"
                          className={a.select}
                          required
                          value={productForm.providerId}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, providerId: e.target.value }))
                          }
                        >
                          <option value="">Seleccionar…</option>
                          {providers.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.razonSocial}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={a.field}>
                        <label className={a.label} htmlFor="prod-kind">
                          Tipo de escala
                        </label>
                        <select
                          id="prod-kind"
                          className={a.select}
                          value={productForm.kind}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              kind: e.target.value as 'measure' | 'option',
                            }))
                          }
                        >
                          <option value="measure">Medida ordenada (regla Nonio)</option>
                          <option value="option">Opción / terminación (fichas)</option>
                        </select>
                      </div>
                      <div className={`${a.field} ${a.fieldWide}`}>
                        <label className={a.label} htmlFor="prod-tags">
                          Tags de búsqueda / sinónimos
                        </label>
                        <input
                          id="prod-tags"
                          className={a.input}
                          value={productForm.tags}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, tags: e.target.value }))
                          }
                          placeholder="Ej.: madera chapa punta paris"
                        />
                      </div>
                      <div className={`${a.field} ${a.fieldWide}`}>
                        <label className={a.label} htmlFor="prod-desc">
                          Descripción técnica (opcional)
                        </label>
                        <textarea
                          id="prod-desc"
                          className={a.textarea}
                          value={productForm.description}
                          onChange={(e) =>
                            setProductForm((prev) => ({ ...prev, description: e.target.value }))
                          }
                        />
                      </div>
                    </div>

                    <div className={a.toolbarInline}>
                      <button type="submit" className={a.btnPrimary} disabled={saving}>
                        {saving ? 'Guardando…' : 'Guardar producto'}
                      </button>
                    </div>
                  </div>
                </form>

                {selectedProduct && (
                  <section className={a.section}>
                    <header className={a.sectionHead}>
                      <h2 className={a.sectionTitle}>
                        Variantes (unidad de precio, costo y stock)
                      </h2>
                      <button
                        type="button"
                        className={`${a.btnPrimary} ${a.btnSmall}`}
                        onClick={() => {
                          setEditingVariantId('new');
                          setVariantForm(EMPTY_VARIANT_FORM);
                        }}
                      >
                        + Nueva variante
                      </button>
                    </header>

                    {editingVariantId !== null && (
                      <form
                        className={a.sectionBody}
                        style={{ borderBottom: '1px solid var(--line)' }}
                        onSubmit={handleSaveVariant}
                      >
                        <div className={a.formGrid}>
                          <div className={a.field}>
                            <label className={a.label} htmlFor="var-sku">
                              SKU
                            </label>
                            <input
                              id="var-sku"
                              className={a.input}
                              required
                              value={variantForm.sku}
                              onChange={(e) =>
                                setVariantForm((prev) => ({ ...prev, sku: e.target.value }))
                              }
                            />
                          </div>
                          <div className={a.field}>
                            <label className={a.label} htmlFor="var-label">
                              Medida / Atributo
                            </label>
                            <input
                              id="var-label"
                              className={a.input}
                              required
                              value={variantForm.label}
                              onChange={(e) =>
                                setVariantForm((prev) => ({ ...prev, label: e.target.value }))
                              }
                            />
                          </div>
                          <div className={a.field}>
                            <label className={a.label} htmlFor="var-cost">
                              Costo interno ($)
                            </label>
                            <input
                              id="var-cost"
                              type="number"
                              min="0"
                              step="0.01"
                              className={a.input}
                              required
                              value={variantForm.cost}
                              onChange={(e) =>
                                setVariantForm((prev) => ({ ...prev, cost: e.target.value }))
                              }
                            />
                          </div>
                          <div className={a.field}>
                            <label className={a.label} htmlFor="var-price">
                              Precio venta ($)
                            </label>
                            <input
                              id="var-price"
                              type="number"
                              min="0"
                              step="0.01"
                              className={a.input}
                              required
                              value={variantForm.price}
                              onChange={(e) =>
                                setVariantForm((prev) => ({ ...prev, price: e.target.value }))
                              }
                            />
                          </div>
                          {editingVariantId === 'new' && (
                            <div className={a.field}>
                              <label className={a.label} htmlFor="var-stock">
                                Stock inicial
                              </label>
                              <input
                                id="var-stock"
                                type="number"
                                min="0"
                                className={a.input}
                                value={variantForm.stock}
                                onChange={(e) =>
                                  setVariantForm((prev) => ({ ...prev, stock: e.target.value }))
                                }
                              />
                            </div>
                          )}
                          <div className={a.field}>
                            <label className={a.label} htmlFor="var-min">
                              Stock mínimo
                            </label>
                            <input
                              id="var-min"
                              type="number"
                              min="0"
                              className={a.input}
                              value={variantForm.minStock}
                              onChange={(e) =>
                                setVariantForm((prev) => ({ ...prev, minStock: e.target.value }))
                              }
                            />
                          </div>
                          <div className={a.field}>
                            <label className={a.label} htmlFor="var-order">
                              Orden en regla
                            </label>
                            <input
                              id="var-order"
                              type="number"
                              min="0"
                              step="0.1"
                              className={a.input}
                              value={variantForm.order}
                              onChange={(e) =>
                                setVariantForm((prev) => ({ ...prev, order: e.target.value }))
                              }
                            />
                          </div>
                          <div className={a.field}>
                            <label className={a.label} htmlFor="var-loc">
                              Ubicación
                            </label>
                            <input
                              id="var-loc"
                              className={a.input}
                              value={variantForm.location}
                              onChange={(e) =>
                                setVariantForm((prev) => ({ ...prev, location: e.target.value }))
                              }
                            />
                          </div>
                        </div>

                        <div className={a.toolbarInline}>
                          <button type="submit" className={a.btnPrimary} disabled={saving}>
                            {editingVariantId === 'new' ? 'Crear variante' : 'Guardar cambios'}
                          </button>
                          <button
                            type="button"
                            className={a.btnGhost}
                            onClick={() => setEditingVariantId(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    )}

                    <div className={a.tableWrap}>
                      <table className={a.table}>
                        <thead>
                          <tr>
                            <th>SKU</th>
                            <th>Medida</th>
                            <th className={a.right}>Costo</th>
                            <th className={a.right}>Venta</th>
                            <th className={a.right}>Margen</th>
                            <th className={a.right}>Stock / Mín.</th>
                            <th>Ubicación</th>
                            <th className={a.right}>Acciones</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedProduct.variants.map((v) => {
                            const cost = v.cost ?? 0;
                            const marginPct =
                              cost > 0 ? (((v.price - cost) / cost) * 100).toFixed(0) : '—';
                            const tone =
                              v.stockState === 'out'
                                ? 'danger'
                                : v.stockState === 'low'
                                  ? 'warn'
                                  : 'ok';
                            return (
                              <tr
                                key={v.id}
                                className={!v.active ? a.inactiveRow : undefined}
                              >
                                <td className={a.mono}>{v.sku}</td>
                                <td className={a.mono}>{v.label}</td>
                                <td className={a.right}>{money(cost)}</td>
                                <td className={a.right}>{money(v.price)}</td>
                                <td className={a.right}>{marginPct === '—' ? '—' : `${marginPct}%`}</td>
                                <td className={a.right}>
                                  <span className={a.badge} data-tone={tone}>
                                    {count(v.stock)} / {count(v.minStock)}
                                  </span>
                                </td>
                                <td>{v.location}</td>
                                <td>
                                  <div className={a.actionsCell}>
                                    <button
                                      type="button"
                                      className={`${a.btnGhost} ${a.btnSmall}`}
                                      onClick={() => startEditVariant(v)}
                                    >
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      className={`${v.active ? a.btnDanger : a.btnGhost} ${a.btnSmall}`}
                                      disabled={saving}
                                      onClick={() => void handleToggleVariantActive(v)}
                                    >
                                      {v.active ? 'Baja' : 'Activar'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {tab === 'categorias' && (
        <div className={a.scroll}>
          <form className={a.section} onSubmit={handleCreateCategory}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Nueva categoría</h2>
            </header>
            <div className={a.sectionBody}>
              <div className={a.formGrid}>
                <div className={a.field}>
                  <label className={a.label} htmlFor="cat-name">
                    Nombre
                  </label>
                  <input
                    id="cat-name"
                    className={a.input}
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                  />
                </div>
                <div className={a.field}>
                  <label className={a.label} htmlFor="cat-desc">
                    Descripción (opcional)
                  </label>
                  <input
                    id="cat-desc"
                    className={a.input}
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <button type="submit" className={a.btnPrimary} disabled={saving}>
                  Agregar categoría
                </button>
              </div>
            </div>
          </form>

          <section className={a.section}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Categorías registradas</h2>
            </header>
            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>Estado</th>
                    <th className={a.right}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id} className={!cat.active ? a.inactiveRow : undefined}>
                      <td className={a.mono}>{cat.id}</td>
                      <td>{cat.name}</td>
                      <td>{cat.description || '—'}</td>
                      <td>
                        <span className={a.badge} data-tone={cat.active ? 'ok' : 'danger'}>
                          {cat.active ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td>
                        <div className={a.actionsCell}>
                          <button
                            type="button"
                            className={`${cat.active ? a.btnDanger : a.btnGhost} ${a.btnSmall}`}
                            disabled={saving}
                            onClick={async () => {
                              setSaving(true);
                              try {
                                if (cat.active) await deleteCategoryApi(cat.id);
                                else await updateCategoryApi(cat.id, { active: true });
                                await loadAll();
                              } catch (err) {
                                setError(err instanceof Error ? err.message : 'Error al actualizar categoría.');
                              } finally {
                                setSaving(false);
                              }
                            }}
                          >
                            {cat.active ? 'Dar de baja' : 'Reactivar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'marcas' && (
        <div className={a.scroll}>
          <form className={a.section} onSubmit={handleCreateBrand}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Nueva marca</h2>
            </header>
            <div className={a.sectionBody}>
              <div className={a.toolbarInline}>
                <input
                  className={a.input}
                  required
                  placeholder="Nombre de la marca (ej.: Bosch, Bulit)"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                />
                <button type="submit" className={a.btnPrimary} disabled={saving}>
                  Agregar marca
                </button>
              </div>
            </div>
          </form>

          <section className={a.section}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Marcas registradas</h2>
            </header>
            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Marca</th>
                    <th>Estado</th>
                    <th className={a.right}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {brands.map((brand) => (
                    <tr key={brand.id} className={!brand.active ? a.inactiveRow : undefined}>
                      <td className={a.mono}>{brand.id}</td>
                      <td>{brand.name}</td>
                      <td>
                        <span className={a.badge} data-tone={brand.active ? 'ok' : 'danger'}>
                          {brand.active ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td>
                        <div className={a.actionsCell}>
                          <button
                            type="button"
                            className={`${brand.active ? a.btnDanger : a.btnGhost} ${a.btnSmall}`}
                            disabled={saving}
                            onClick={async () => {
                              setSaving(true);
                              try {
                                if (brand.active) await deleteBrandApi(brand.id);
                                else await updateBrandApi(brand.id, { active: true });
                                await loadAll();
                              } catch (err) {
                                setError(err instanceof Error ? err.message : 'Error al actualizar marca.');
                              } finally {
                                setSaving(false);
                              }
                            }}
                          >
                            {brand.active ? 'Dar de baja' : 'Reactivar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'reglas' && (
        <div className={a.scroll}>
          <form className={a.section} onSubmit={handleCreateRule}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Nueva regla o sinónimo de mostrador (IA)</h2>
            </header>
            <div className={a.sectionBody}>
              <div className={a.formGrid}>
                <div className={a.field}>
                  <label className={a.label} htmlFor="rule-type">
                    Tipo
                  </label>
                  <select
                    id="rule-type"
                    className={a.select}
                    value={ruleType}
                    onChange={(e) =>
                      setRuleType(e.target.value as 'SINONIMO' | 'JERGA' | 'REGLA')
                    }
                  >
                    <option value="SINONIMO">SINÓNIMO</option>
                    <option value="JERGA">JERGA</option>
                    <option value="REGLA">REGLA</option>
                  </select>
                </div>
                <div className={a.field}>
                  <label className={a.label} htmlFor="rule-term">
                    Término
                  </label>
                  <input
                    id="rule-term"
                    className={a.input}
                    required
                    value={ruleTerm}
                    onChange={(e) => setRuleTerm(e.target.value)}
                    placeholder="Ej.: moladora"
                  />
                </div>
                <div className={a.field}>
                  <label className={a.label} htmlFor="rule-fix">
                    Equivalencia / Corrección
                  </label>
                  <input
                    id="rule-fix"
                    className={a.input}
                    required
                    value={ruleFix}
                    onChange={(e) => setRuleFix(e.target.value)}
                    placeholder="Ej.: amoladora"
                  />
                </div>
              </div>
              <div>
                <button type="submit" className={a.btnPrimary} disabled={saving}>
                  Guardar regla
                </button>
              </div>
            </div>
          </form>

          <section className={a.section}>
            <header className={a.sectionHead}>
              <h2 className={a.sectionTitle}>Reglas cargadas</h2>
            </header>
            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Término</th>
                    <th>Corrección / Directiva</th>
                    <th>Estado</th>
                    <th className={a.right}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((rule) => (
                    <tr key={rule.id} className={!rule.activa ? a.inactiveRow : undefined}>
                      <td>
                        <span className={a.badge}>{rule.tipo}</span>
                      </td>
                      <td className={a.mono}>{rule.termino}</td>
                      <td>{rule.correccion}</td>
                      <td>
                        <span className={a.badge} data-tone={rule.activa ? 'ok' : 'danger'}>
                          {rule.activa ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td>
                        <div className={a.actionsCell}>
                          <button
                            type="button"
                            className={`${rule.activa ? a.btnDanger : a.btnGhost} ${a.btnSmall}`}
                            disabled={saving}
                            onClick={async () => {
                              setSaving(true);
                              try {
                                if (rule.activa) await deleteBusinessRuleApi(rule.id);
                                else await updateBusinessRuleApi(rule.id, { activa: true });
                                await loadAll();
                              } catch (err) {
                                setError(err instanceof Error ? err.message : 'Error al actualizar regla.');
                              } finally {
                                setSaving(false);
                              }
                            }}
                          >
                            {rule.activa ? 'Desactivar' : 'Reactivar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
