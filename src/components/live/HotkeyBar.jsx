import { Eye, CheckCircle2, XCircle, RotateCw } from 'lucide-react';

/**
 * Minimal hotkey bar — compact 3D-styled icon buttons with faint keycap hints
 * that stay nearly invisible to a live audience (reveal on hover/focus).
 */
export default function HotkeyBar({ activeQuestion, answerRevealed, onReveal, onCorrect, onWrong, onPass }) {
  const isEssay = activeQuestion?.type === 'essay';
  const keys = [
    { key: '1', label: 'Reveal', icon: Eye, onClick: onReveal, disabled: isEssay || answerRevealed, tone: 'text-primary' },
    { key: 'C', label: 'Correct', icon: CheckCircle2, onClick: onCorrect, tone: 'text-accent2' },
    { key: 'X', label: 'Wrong', icon: XCircle, onClick: onWrong, tone: 'text-destructive' },
    { key: 'P', label: 'Pass', icon: RotateCw, onClick: onPass, tone: 'text-yellow-600 dark:text-yellow-300' },
  ];
  return (
    <div className="flex items-center justify-center gap-2">
      {keys.map((k) => {
        const Icon = k.icon;
        return (
          <button
            key={k.key}
            onClick={k.onClick}
            disabled={k.disabled}
            title={`${k.label} (${k.key})`}
            aria-label={k.label}
            className={`group glass rounded-xl px-3 py-2 flex items-center gap-2 border border-foreground/10 transition ${k.disabled ? 'opacity-25 cursor-not-allowed' : 'hover:bg-foreground/10'}`}
          >
            <Icon className={`h-4 w-4 icon-3d ${k.tone}`} />
            <kbd className="kbd-3d opacity-20 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">{k.key}</kbd>
          </button>
        );
      })}
    </div>
  );
}