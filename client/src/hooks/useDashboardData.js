import { useEffect, useMemo, useState, useCallback } from 'react';
import { adminApi } from '../lib/api';

function useEndpoint(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  const refetch = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    adminApi
      .get(path, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setData(res.data);
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setError(err.message || 'Error al cargar');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, version]);

  return useMemo(() => ({ data, loading, error, refetch }), [data, loading, error, refetch]);
}

export function useDashboardData(days = 30) {
  const paths = useMemo(
    () => ({
      kpis: `/dashboard/kpis?days=${days}`,
      timeSeries: `/dashboard/sales-timeseries?days=${days}`,
      categoryDistribution: `/dashboard/category-distribution?days=${days}`,
      topProducts: `/dashboard/top-products?days=${days}&limit=10`,
    }),
    [days],
  );

  const kpis = useEndpoint(paths.kpis);
  const timeSeries = useEndpoint(paths.timeSeries);
  const categoryDistribution = useEndpoint(paths.categoryDistribution);
  const topProducts = useEndpoint(paths.topProducts);

  return useMemo(
    () => ({ kpis, timeSeries, categoryDistribution, topProducts }),
    [kpis, timeSeries, categoryDistribution, topProducts],
  );
}

// Hook independiente: critical-debts no depende del rango del dashboard.
// Vive en su propio ciclo de fetch para no re-animar al cambiar days.
export function useCriticalDebts() {
  return useEndpoint('/dashboard/critical-debts?days=30&limit=5');
}
