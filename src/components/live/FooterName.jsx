import { useState, useEffect, useRef } from 'react';

export default function FooterName({ names, spinning, result, placeholder }) {
  const [display, setDisplay] = useState('');
  const idx = useRef(0);

  useEffect(() => {
    if (!spinning || !names.length) return;
    const id = setInterval(() => {
      idx.current = (idx.current + 1) % names.length;
      setDisplay(names[idx.current]);
    }, 70);
    return () => clearInterval(id);
  }, [spinning, names]);

  useEffect(() => {
    if (!spinning) setDisplay(result || '');
  }, [spinning, result]);

  const text = spinning ? display : result || placeholder || '\u2014';

  return (
    <div className={`rounded-xl border bg-foreground/5 px-5 py-4 min-h-[64px] flex items-center transition-all ${spinning ? 'border-primary/50 glow-primary' : result ? 'border-accent2/50 glow-accent2' : 'border-foreground/10'}`}>
      <span className={`font-display font-extrabold tracking-tight break-words truncate ${spinning ? 'text-primary text-2xl' : result ? 'text-accent2 text-3xl' : 'text-muted-foreground/50 text-xl'}`}>
        {text}
      </span>
    </div>
  );
}