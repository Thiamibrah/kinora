// Deux crochets (« hooks ») pour parler au serveur depuis un écran :
//
//   const call = useApi();                 // appel ponctuel (enregistrer, supprimer…)
//   await call('/activities', { method: 'POST', body });
//
//   const { data, error, loading, reload } = useFetch('/home');   // lecture
//
// Ils ajoutent le jeton tout seuls, et si le serveur répond 401 (jeton
// refusé), ils déconnectent l'utilisateur.
// useFetch recharge les données à chaque fois que l'écran revient au premier
// plan : après avoir enregistré une séance, l'Accueil est à jour en y revenant.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api, ApiError } from './api';
import { useAuth } from '../features/auth/AuthProvider';

export function useApi() {
  const { token, signOut } = useAuth();
  return useCallback(
    async (path, options = {}) => {
      try {
        return await api(path, { ...options, token });
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) await signOut();
        throw e;
      }
    },
    [token, signOut]
  );
}

export function useFetch(path) {
  const call = useApi();
  const [state, setState] = useState({ data: null, error: null, loading: true });

  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      setState({ data: await call(path), error: null, loading: false });
    } catch (e) {
      setState((s) => ({ ...s, error: e, loading: false }));
    }
  }, [call, path]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { ...state, reload };
}
