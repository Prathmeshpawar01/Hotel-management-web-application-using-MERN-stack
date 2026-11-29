import { useCallback, useEffect, useState } from 'react';
import { getQuote } from '../api/orderApi';
import { getErrorMessage } from '../api/axiosClient';
import useDebounce from './useDebounce';

/**
 * Asks the server to price the cart whenever items or the service type change.
 * Waits briefly after quantity clicks so we do not send a request for every click.
 * The previous quote stays visible while a new one loads.
 */
export default function useQuote(items, serviceType) {
  const debouncedKey = useDebounce(JSON.stringify(items), 300);
  const [state, setState] = useState({ quote: null, loading: items.length > 0, error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const list = JSON.parse(debouncedKey);
    if (list.length === 0) {
      setState({ quote: null, loading: false, error: null });
      return undefined;
    }
    let active = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    getQuote(list, serviceType)
      .then((quote) => active && setState({ quote, loading: false, error: null }))
      .catch((error) => active && setState({ quote: null, loading: false, error: getErrorMessage(error) }));
    return () => {
      active = false;
    };
  }, [debouncedKey, serviceType, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { ...state, reload };
}
