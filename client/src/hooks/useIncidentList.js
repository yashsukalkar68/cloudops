import { useCallback, useEffect, useState } from 'react';
import { fetchIncidents } from '../api/incidentApi';
import { getErrorMessage } from '../utils/errors';

// Loads incidents whenever the filters change. Typing in search waits 300ms.
export default function useIncidentList(filters) {
  const [state, setState] = useState({ incidents: [], loading: true, error: '' });
  const [reloadCount, setReloadCount] = useState(0);
  const reload = useCallback(() => setReloadCount((n) => n + 1), []);
  const { search, status, priority, category } = filters;

  useEffect(() => {
    let ignore = false; // stops an old, slow response overwriting a newer one
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, error: '' }));
      try {
        const { incidents } = await fetchIncidents({ search, status, priority, category });
        if (!ignore) setState({ incidents, loading: false, error: '' });
      } catch (err) {
        if (!ignore) setState((s) => ({ ...s, loading: false, error: getErrorMessage(err) }));
      }
    }, search ? 300 : 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [search, status, priority, category, reloadCount]);

  return { ...state, reload };
}
