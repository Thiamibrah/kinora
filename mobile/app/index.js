// Point d'entrée « / » : l'app installée s'ouvre toujours ici.
// Avant, « / » était l'Accueil, protégé par la connexion : au premier
// lancement (pas encore connecté), aucune page ne correspondait à « / » et
// l'app affichait « Unmatched Route ». Désormais « / » aiguille :
// connecté → Accueil ; pas connecté → écran de connexion.
import { Redirect } from 'expo-router';
import { useAuth } from '../src/features/auth/AuthProvider';

export default function Index() {
  const { user } = useAuth();
  return <Redirect href={user ? '/home' : '/sign-in'} />;
}
