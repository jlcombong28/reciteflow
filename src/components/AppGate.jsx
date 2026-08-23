import { useLocalStorage } from '@/hooks/useLocalStorage';
import AccessGate from './AccessGate';

export default function AppGate({ children }) {
  const [unlocked, setUnlocked] = useLocalStorage('rf-unlocked', false);
  const [, setActiveTrainer] = useLocalStorage('rf-active-trainer', '');

  if (!unlocked) {
    return (
      <AccessGate
        onUnlock={(trainer) => {
          setActiveTrainer(trainer);
          setUnlocked(true);
        }}
      />
    );
  }
  return children;
}