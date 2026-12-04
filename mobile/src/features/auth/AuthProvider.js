// État de connexion partagé par toute l'application.
//
// - Le jeton est rangé dans SecureStore (coffre chiffré d'Android), jamais en
//   clair dans AsyncStorage.
// - Au démarrage, on relit le jeton et on demande /me au serveur : s'il répond
//   401 (jeton expiré ou « déconnecté partout »), on oublie le jeton.
//
// Utilisation dans un écran :  const { user, signIn, signOut } = useAuth();
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api, ApiError } from '../../services/api';

const TOKEN_KEY = 'kinora.token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false); // false tant qu'on n'a pas relu le coffre

  // Démarrage : relire le jeton et vérifier qu'il est toujours valable.
  useEffect(() => {
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(TOKEN_KEY);
        if (saved) {
          const { user: me } = await api('/me', { token: saved });
          setToken(saved);
          setUser(me);
        }
      } catch (e) {
        // 401 : jeton refusé → on l'efface. Réseau coupé : on garde le jeton,
        // mais l'utilisateur verra l'écran de connexion jusqu'au retour du réseau.
        if (e instanceof ApiError && e.status === 401) await SecureStore.deleteItemAsync(TOKEN_KEY);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const saveSession = useCallback(async (session) => {
    await SecureStore.setItemAsync(TOKEN_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
  }, []);

  const signIn = useCallback(
    async (email, password) => saveSession(await api('/auth/login', { method: 'POST', body: { email, password } })),
    [saveSession]
  );

  const signUp = useCallback(
    async (fields) => saveSession(await api('/auth/register', { method: 'POST', body: fields })),
    [saveSession]
  );

  const resetPassword = useCallback(
    async (fields) => saveSession(await api('/auth/password/reset', { method: 'POST', body: fields })),
    [saveSession]
  );

  // Déconnexion de CET appareil : on oublie simplement le jeton.
  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Déconnexion de TOUS les appareils : le serveur invalide tous les jetons.
  const signOutEverywhere = useCallback(async () => {
    await api('/auth/logout-all', { method: 'POST', token });
    await signOut();
  }, [token, signOut]);

  // Modifier son profil (prénom, fuseau, mesures anonymes) : le serveur renvoie
  // le compte à jour, qu'on garde en mémoire pour que tous les écrans le voient.
  const updateProfile = useCallback(async (changes) => {
    const { user: updated } = await api('/me', { method: 'PATCH', body: changes, token });
    setUser(updated);
    return updated;
  }, [token]);

  // Nouveau mot de passe : le serveur déconnecte les autres appareils et
  // renvoie un nouveau jeton pour celui-ci, qu'on enregistre.
  const changePassword = useCallback(
    async (fields) => saveSession(await api('/me/password', { method: 'POST', body: fields, token })),
    [token, saveSession]
  );

  const changeEmail = useCallback(async (fields) => {
    const { user: updated } = await api('/me/email', { method: 'POST', body: fields, token });
    setUser(updated);
    return updated;
  }, [token]);

  // Suppression définitive du compte, puis oubli du jeton sur ce téléphone.
  const deleteAccount = useCallback(async (fields) => {
    await api('/me', { method: 'DELETE', body: fields, token });
    await signOut();
  }, [token, signOut]);

  const value = useMemo(
    () => ({ ready, user, token, signIn, signUp, resetPassword, signOut, signOutEverywhere, updateProfile, changePassword, changeEmail, deleteAccount }),
    [ready, user, token, signIn, signUp, resetPassword, signOut, signOutEverywhere, updateProfile, changePassword, changeEmail, deleteAccount]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé à l’intérieur de <AuthProvider>.');
  return ctx;
}
