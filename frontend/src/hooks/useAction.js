import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/axiosClient';

/**
 * Runs a button action with a busy state and a success or error message.
 * `busyKey` tells which button is working, so only that one shows "Please wait".
 */
export default function useAction() {
  const [busyKey, setBusyKey] = useState(null);

  const run = useCallback(async (key, action, successMessage) => {
    setBusyKey(key);
    try {
      const result = await action();
      if (successMessage) toast.success(successMessage);
      return { ok: true, result };
    } catch (error) {
      toast.error(getErrorMessage(error));
      return { ok: false, error };
    } finally {
      setBusyKey(null);
    }
  }, []);

  return { busyKey, run };
}
