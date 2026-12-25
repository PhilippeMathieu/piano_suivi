import { useEffect } from 'preact/hooks';
import { init } from './core/state';
import { autoSync, syncState } from './core/sync';
import { Home } from './screens/Home';
import { Exercise } from './screens/Exercise';
import { Seance } from './screens/Seance';
import { Notes } from './screens/Notes';
import { Cours } from './screens/Cours';
import { Quiz } from './screens/Quiz';
import { Tabs, Toast, toast, useRoute } from './ui/kit';

export function App() {
  const r = useRoute();
  useEffect(() => {
    init();
    try {
      void navigator.storage?.persist?.();
    } catch {
      /* facultatif */
    }
    const sync = (): void =>
      void autoSync().then((r) => {
        if (r.weeks) toast('Nouvelle semaine récupérée.');
        else if (r.conseils) toast('Nouveaux conseils de Claude.');
      });
    sync();
    const onVis = (): void => {
      if (!document.hidden) sync();
      else void syncState();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  const [a, b, c] = r;
  const tab = a === 'notes' ? 'notes' : a === 'cours' ? 'cours' : a === 'quiz' ? 'quiz' : '';
  return (
    <>
      {a === 'ex' && b ? <Exercise exId={b} /> : a === 'seance' && b && c ? <Seance key={c} exId={b} stepId={c} /> : a === 'notes' ? <Notes /> : a === 'cours' ? <Cours /> : a === 'quiz' ? <Quiz /> : <Home />}
      {a !== 'seance' && <Tabs route={tab} />}
      <Toast />
    </>
  );
}
