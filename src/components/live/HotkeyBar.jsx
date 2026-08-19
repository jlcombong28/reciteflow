import { Eye, CheckCircle2, XCircle, RotateCw } from 'lucide-react';

export default function HotkeyBar({ activeQuestion, answerRevealed, onReveal, onCorrect, onWrong, onPass }) {
  const isEssay = activeQuestion?.type === 'essay';
  const keys = [
    { key: '1', label: 'Reveal', icon: Eye, color: 'text-primary', border: 'border-primary/40', onClick: onReveal, disabled: isEssay || answerRevealed },
    { key: 'C', label: 'Correct', icon: CheckCircle2, color: 'text-accent2', border: 'border-accent2/40', onClick: onCorrect },
    { key: 'X', label: 'Wrong', icon: XCircle, color: 'text-destructive', border: 'border-destructive/40', onClick: onWrong },
    { key: 'P', label: 'Pass', icon: RotateCw, color: 'text-yellow-300', border: 'border-yellow-400/40', onClick: onPass },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      {keys.map((k) => (
        <button
          key={k.key}
          onClick={k.onClick}
          disabled={k.disabled}
          className={`glass rounded-xl p-3 flex flex-col items-center gap-1 border ${k.border} ${k.disabled ? 'opacity-30 cursor-not-allowed' : 'hover:bg-foreground/10 transition'}`}
        >
          <span className={`flex items-center gap-1.5 font-display font-bold ${k.color}`}>
            <kbd className="h-6 w-6 rounded-md bg-foreground/10 flex items-center justify-center text-sm">{k.key}</kbd>
            <k.icon className="h-4 w-4" />
          </span>
          <span className="text-xs text-muted-foreground">{k.label}</span>
        </button>
      ))}
    </div>
  );
}