import { useRef, useEffect } from 'react';

const FACES = 10;
const FACE_H = 40; // px per face tile
const toRad = (d) => (d * Math.PI) / 180;
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

// Per-face visibility based on its angle relative to the camera (front = 1, tangents = 0)
function faceOpacity(baseAngleDeg, containerAngleDeg) {
  let norm = (((baseAngleDeg + containerAngleDeg) % 360) + 360) % 360;
  if (norm > 180) norm -= 360;
  return Math.max(0, Math.cos(toRad(norm)));
}

/**
 * Stage 1 — 3D Cylindrical Drum Reel.
 * Names rotate vertically along a cylinder (perspective + preserve-3d) with
 * per-face opacity falloff at the top/bottom tangents and dynamic motion blur.
 * Spins fast, brakes via an easeOutCubic curve, and slams flat at `duration`.
 *
 * The container transform is owned entirely by the rAF loop (never by React's
 * style prop) so re-renders never snap the reel back to 0 mid-spin.
 */
export default function CylinderReel({ target, roster, spin = 0, duration, onLock }) {
  const containerRef = useRef(null);
  const faceRefs = useRef([]);
  const rafRef = useRef(null);
  const startRef = useRef(null);

  const step = 360 / FACES;
  // Seamless cylinder tiling: radius from face height.
  const radius = FACE_H / 2 / Math.tan(toRad(180 / FACES));

  // Rebuild faces whenever a new target arrives; target sits on the last face.
  const faces = useRef([]);
  if (spin > 0 && (faces.current.length === 0 || faces.current[FACES - 1] !== target)) {
    const arr = [];
    for (let i = 0; i < FACES - 1; i += 1) {
      arr.push(roster && roster.length ? roster[Math.floor(Math.random() * roster.length)] : '…');
    }
    arr.push(target || '…');
    faces.current = arr;
  }
  if (faces.current.length === 0) faces.current = [target || '…'];

  useEffect(() => {
    if (!spin) return;
    const targetIndex = FACES - 1;
    const spins = 4; // full rotations before settling
    const finalAngle = -(spins * 360) - targetIndex * step; // scroll-down direction
    startRef.current = null;

    const tick = (ts) => {
      if (startRef.current === null) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / duration, 1);
      const eased = easeOutCubic(progress);
      const angle = finalAngle * eased;
      const c = containerRef.current;
      if (c) {
        c.style.transform = `rotateX(${angle}deg)`;
        c.style.filter = `blur(${(1 - progress) * 5}px)`;
        faceRefs.current.forEach((el, k) => {
          if (!el) return;
          el.style.opacity = faceOpacity(k * step, angle).toFixed(3);
        });
      }
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        if (c) c.style.filter = 'blur(0px)';
        if (onLock) onLock();
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spin]);

  return (
    <div className="relative h-20 w-full overflow-hidden" style={{ perspective: '1100px' }}>
      <div ref={containerRef} className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
        {faces.current.map((name, k) => (
          <div
            key={k}
            ref={(el) => { faceRefs.current[k] = el; }}
            className="absolute left-0 right-0 flex items-center justify-center"
            style={{
              top: '50%',
              height: `${FACE_H}px`,
              marginTop: `-${FACE_H / 2}px`,
              transform: `rotateX(${k * step}deg) translateZ(${radius}px)`,
              opacity: faceOpacity(k * step, 0).toFixed(3),
              backfaceVisibility: 'hidden',
            }}
          >
            <span className="font-display font-bold text-sm truncate px-1 text-foreground">{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}