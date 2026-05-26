import { Outlet, useLocation, useMatch, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import CatalogCartDrawer from '../components/CatalogCartDrawer';
import MisOrdenesDrawer from '../components/MisOrdenesDrawer';
import EditarPerfilDrawer from '../components/EditarPerfilDrawer';
import MobileSearchDrawer from '../components/MobileSearchDrawer';
import TopBar from '../components/TopBar';
import SiteHeader from '../components/SiteHeader';
import MobileMenu from '../components/MobileMenu';
import SiteFooter from '../components/SiteFooter';
import WhatsAppButton from '../components/WhatsAppButton';
import { useCustomerSession } from '../context/CustomerSessionContext';
import { customerApi, publicApi } from '../lib/api';
import { createEmptyFacetState } from '../lib/catalog';
import {
  createCheckoutPayload,
  getCheckoutSummary,
  getWhatsappAvailability,
  loadStoredCartItems,
  saveStoredCartItems,
  sendCheckoutViaWhatsApp,
} from '../lib/checkout';

const PAGE_SIZE = 20;

function updateCartItem(items, id, updater) {
  return items.reduce((next, item) => {
    if (item.id_producto !== id) {
      next.push(item);
      return next;
    }

    const updated = updater(item);
    if (updated && updated.quantity > 0) {
      next.push(updated);
    }

    return next;
  }, []);
}

function buildCatalogParams({ page, search, activeType, selectedFacets }) {
  const params = new URLSearchParams();

  params.set('limit', String(PAGE_SIZE));
  params.set('offset', String((page - 1) * PAGE_SIZE));

  if (search) {
    params.set('search', search);
  }

  if (activeType) {
    params.set('tipo', activeType);
  }

  ['tamano', 'coloreado', 'temporada', 'personaje', 'tipo_libro', 'grado'].forEach((key) => {
    const values = selectedFacets[key] || [];
    if (values.length > 0) {
      params.set(key, values.join(','));
    }
  });

  (selectedFacets.uso || []).forEach((value) => {
    params.set(value, 'true');
  });

  return params;
}

function CatalogPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const detailRouteMatch = useMatch('/producto/:slug');
  const checkoutRouteMatch = useMatch('/pedido');
  const { customer, isAuthenticated, startLogin, logout } = useCustomerSession();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeType, setActiveType] = useState(() => {
    const tipo = searchParams.get('tipo');
    return ['F', 'L', 'D', 'M'].includes(tipo) ? tipo : null;
  });
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState(loadStoredCartItems);
  const [selectedFacets, setSelectedFacets] = useState(() => {
    const facets = createEmptyFacetState();
    const tipoLibro = searchParams.get('tipo_libro');
    if (tipoLibro) facets.tipo_libro = tipoLibro.split(',').filter(Boolean);
    return facets;
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleOrdersClick = () => {
    if (isAuthenticated) {
      setOrdersOpen(true);
    } else {
      startLogin(`${location.pathname}${location.search}`);
    }
  };

  const handleProfileClick = () => {
    if (isAuthenticated) {
      setProfileOpen(true);
    } else {
      startLogin(`${location.pathname}${location.search}`);
    }
  };
  const [pagination, setPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
    hasMore: false,
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const tipo = searchParams.get('tipo');
    setActiveType(['F', 'L', 'D', 'M'].includes(tipo) ? tipo : null);
  }, [searchParams]);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [detailRouteMatch]);

  useEffect(() => {
    if (!mobileSidebarOpen) {
      return undefined;
    }

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [mobileSidebarOpen]);

  const facetSignature = useMemo(() => JSON.stringify(selectedFacets), [selectedFacets]);

  useEffect(() => {
    setPage(1);
  }, [activeType, debouncedSearch, facetSignature]);

  useEffect(() => {
    saveStoredCartItems(cartItems);
  }, [cartItems]);

  useEffect(() => {
    let cancelled = false;

    async function fetchCatalog() {
      setLoading(true);
      setError('');

      const params = buildCatalogParams({
        page,
        search: debouncedSearch,
        activeType,
        selectedFacets,
      });

      try {
        const response = await publicApi.get(`/catalogo?${params.toString()}`);
        if (cancelled) return;

        setProducts(response.data ?? []);
        setPagination(
          response.pagination ?? {
            total: response.data?.length ?? 0,
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
            hasMore: false,
          },
        );
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'No se pudo cargar el catálogo');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchCatalog();

    return () => {
      cancelled = true;
    };
  }, [activeType, debouncedSearch, facetSignature, page, retryCount, selectedFacets]);

  const cartQuantities = useMemo(
    () =>
      cartItems.reduce((acc, item) => {
        acc[item.id_producto] = item.quantity;
        return acc;
      }, {}),
    [cartItems],
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );
  const cartSummary = useMemo(() => getCheckoutSummary(cartItems), [cartItems]);
  const whatsappAvailable = getWhatsappAvailability();

  const activeFacetCount = useMemo(
    () => Object.values(selectedFacets).reduce((sum, values) => sum + values.length, 0),
    [selectedFacets],
  );

  const handleSessionClick = () => {
    if (isAuthenticated) {
      navigate('/pedido');
      return;
    }

    startLogin(`${location.pathname}${location.search}`);
  };

  const handleProceedToCheckout = () => {
    if (cartItems.length === 0) {
      toast.error('Agrega productos antes de continuar');
      return;
    }

    setCartOpen(false);

    if (!isAuthenticated) {
      startLogin('/pedido');
      return;
    }

    navigate('/pedido');
  };

  const handleAddToCart = (product, amount = 1) => {
    const stock = Math.max(Number(product.stock) || 0, 0);
    const currentQuantity = cartQuantities[product.id_producto] || 0;
    const safeAmount = Math.max(Number(amount) || 0, 0);

    if (safeAmount === 0) {
      return;
    }

    if (stock === 0) {
      toast.error('Este producto no tiene stock disponible');
      return;
    }

    if (currentQuantity >= stock || currentQuantity + safeAmount > stock) {
      toast.error('No puedes agregar mas piezas que el stock disponible');
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((item) => item.id_producto === product.id_producto);

      if (!existing) {
        return [...prev, { ...product, quantity: safeAmount }];
      }

      return updateCartItem(prev, product.id_producto, (item) => ({
        ...item,
        quantity: item.quantity + safeAmount,
      }));
    });

    setCartOpen(true);
    toast.success(
      safeAmount > 1 ? `${safeAmount} piezas agregadas al carrito` : 'Producto agregado al carrito',
    );
  };

  const changeQuantity = (id, nextQuantity) => {
    setCartItems((prev) => {
      const current = prev.find((item) => item.id_producto === id);
      if (!current) return prev;

      if (nextQuantity > current.stock) {
        toast.error('No puedes superar el stock disponible');
        return prev;
      }

      return updateCartItem(prev, id, (item) => ({ ...item, quantity: nextQuantity }));
    });
  };

  const handleSendWhatsApp = async () => {
    if (cartItems.length === 0) {
      toast.error('Agrega productos antes de enviar');
      return;
    }

    if (!whatsappAvailable) {
      toast.error('Falta configurar el numero de WhatsApp');
      return;
    }

    try {
      const profileRes = await customerApi.get('/me/profile');
      const profile = profileRes.data || {};
      const payload = createCheckoutPayload({
        items: cartItems,
        customerId: profile.id_cliente || customer?.id || null,
        customerEmail: profile.email || customer?.email || '',
        customerDisplayName: profile.nombre || customer?.displayName || '',
        customerPhone: profile.telefono || '',
        customerSchool: profile.escuela || '',
      });

      await sendCheckoutViaWhatsApp(payload);
    } catch {
      toast.error('Error al generar la cotización');
    }
  };

  const sessionLabel = isAuthenticated ? customer?.displayName || 'Mi cuenta' : 'Sesión';

  const handleCategoryChange = (type) => {
    setActiveType(type);
    setSelectedFacets(createEmptyFacetState());
    setPage(1);

    if (type) {
      navigate('/productos');
    } else {
      navigate('/');
    }
  };

  return (
    <div
      data-app-shell
      onContextMenu={(e) => e.preventDefault()}
      className="flex min-h-dvh flex-col bg-slate-50 text-slate-900"
    >
      <TopBar />

      <SiteHeader
        search={search}
        cartCount={cartCount}
        sessionLabel={sessionLabel}
        customerEmail={customer?.email}
        isAuthenticated={isAuthenticated}
        activeType={activeType}
        showSearch={!checkoutRouteMatch}
        onSearchChange={(value) => {
          setSearch(value);

          if (value && location.pathname !== '/productos') {
            setDebouncedSearch(value.trim());
            navigate('/productos');
          }
        }}
        onSearchOpen={() => setMobileSearchOpen(true)}
        onCategoryChange={handleCategoryChange}
        onSessionClick={handleSessionClick}
        onLogout={logout}
        onOpenCart={() => setCartOpen(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onOpenOrders={handleOrdersClick}
        onOpenProfile={handleProfileClick}
      />

      <main className="flex flex-1 flex-col">
        <Outlet
          context={{
            products,
            loading,
            error,
            search,
            activeType,
            page,
            selectedFacets,
            mobileSidebarOpen,
            pagination,
            cartItems,
            cartQuantities,
            cartCount,
            activeFacetCount,
            setProducts,
            setLoading,
            setError,
            setSearch,
            setActiveType,
            setPage,
            setRetryCount,
            setSelectedFacets,
            setMobileSidebarOpen,
            whatsappAvailable,
            onAddToCart: handleAddToCart,
            handleAddToCart,
            onOpenCart: () => setCartOpen(true),
            onChangeQuantity: changeQuantity,
            onSendWhatsApp: handleSendWhatsApp,
          }}
        />
      </main>

      <SiteFooter />

      <CatalogCartDrawer
        open={cartOpen}
        items={cartItems}
        summary={cartSummary}
        onClose={() => setCartOpen(false)}
        onProceed={handleProceedToCheckout}
        onIncrease={(id) => {
          const item = cartItems.find((entry) => entry.id_producto === id);
          if (!item) return;
          changeQuantity(id, item.quantity + 1);
        }}
        onDecrease={(id) => {
          const item = cartItems.find((entry) => entry.id_producto === id);
          if (!item) return;
          changeQuantity(id, item.quantity - 1);
        }}
        onRemove={(id) => setCartItems((prev) => prev.filter((item) => item.id_producto !== id))}
      />

      <MobileMenu
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activeType={activeType}
        onCategoryChange={handleCategoryChange}
        sessionLabel={sessionLabel}
        isAuthenticated={isAuthenticated}
        onSessionClick={handleSessionClick}
        onLogout={logout}
        onOpenOrders={handleOrdersClick}
        onOpenProfile={handleProfileClick}
      />

      <MisOrdenesDrawer open={ordersOpen} onOpenChange={setOrdersOpen} />
      <EditarPerfilDrawer open={profileOpen} onOpenChange={setProfileOpen} />

      <MobileSearchDrawer
        open={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
        onSearch={(term) => setSearch(term)}
      />

      <WhatsAppButton variant="icon" fixed />
    </div>
  );
}

export default CatalogPage;
