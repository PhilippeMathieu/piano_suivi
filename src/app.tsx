import { useEffect } from 'preact/hooks';
import { init } from './core/state';
import { Home } from './screens/Home';
import { Exercise } from './screens/Exercise';
import { Seance } from './screens/Seance';
import { Notes } from './screens/Notes';
import { Cours } from './screens/Cours';
import { Tabs, Toast, useRoute } from './ui/kit';

export function App() {
  const r = useRoute();
  useEffect(() => {
    init();
    try {
      void navigator.storage?.persist?.();
    } catch {
      /* facultatif */
    }
  }, []);
  const [a, b, c] = r;
  const tab = a === 'notes' ? 'notes' : a === 'cours' ? 'cours' : '';
  return (
    <>
      {a === 'ex' && b ? <Exercise exId={b} /> : a === 'seance' && b && c ? <Seance exId={b} stepId={c} /> : a === 'notes' ? <Notes /> : a === 'cours' ? <Cours /> : <Home />}
      {a !== 'seance' && <Tabs route={tab} />}
      <Toast />
    </>
  );
}
