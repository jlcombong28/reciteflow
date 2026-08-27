/**
 * Fullscreen name reveal shown for a few seconds when a reciter is selected.
 */
export default function NameReveal({ name }) {
  if (!name) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-background/97 backdrop-blur-xl animate-fade-in">
      <div className="text-center px-6">
        <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground mb-5 animate-fade-in">Selected Reciter</p>
        <p
          className="font-display font-extrabold leading-none break-words animate-pop text-gradient"
          style={{ fontSize: 'clamp(3rem, 13vw, 10rem)' }}
        >
          {name}
        </p>
      </div>
    </div>
  );
}