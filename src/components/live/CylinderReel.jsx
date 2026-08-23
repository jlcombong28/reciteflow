import { useRef, useEffect } from 'react';

const FACES = 10;
const FACE_H = 40; // px per face tile
const toRad = (d) => (d * Math.PI) / 180;

// Easing curves
const easeInQuad = (u) => u * u;
const easeOutQuad = (u) => 1 - (1 - u) * (1 - u);
const easeOutCubic = (u) => 1 - Math.pow(1 - u, 3);

// Phase breakpoints (fractions of total duration)
const JOLT_END = 0.10;
const CRUISE_END = 0.42;
const EASE_END = 0.80;
const OVER_END = 0.88;
const OVERSHOOT_STEP = 0.16; // fraction of a face step to travel past target

// Per-face visibility based on its angle relative to the camera (front = 1, tangents = 0)
function faceOpacity(baseAngleDeg, containerAngleDeg) {
  let norm = (((baseAngleDeg + containerAngleDeg) % 360) + 360) % 360;
  if (norm > 180) norm -= 360;
  return Math.max(0, Math.cos(toRad(norm)));
}

// Piecewise slot-machine angle: jolt → cruise → ease-out → overshoot → spring-back.
function reelAngle(t, finalAngle, step) {
  const cruiseStart = finalAngle * 0.18; // small fraction reached after jolt
  const cruiseMid = finalAngle * 0.62; // most travel done by end of cruise
  const overAngle = finalAngle - OVERSHOOT_STEP * step; // past target (more negative)

  if (t < JOLT_END) {
    return easeInQuad(t / JOLT_END) * cruiseStart; // accelerate from rest
  }
  if (t < CRUISE_END) {
    const u = (t - JOLT_END) / (CRUISE_END - JOLT_END);
    return cruiseStart + (cruiseMid - cruiseStart) * u; // near-linear high speed
  }
  if (t < EASE_END) {
    const u = (t - CRUISE_END) / (EASE_END - CRUISE_END);
    return cruiseMid + (finalAngle - cruiseMid) * easeOutCubic(u); // decelerate to target
  }
  if (t < OVER_END) {
    const u = (t - EASE_END) / (OVER_END - EASE_END);
    return finalAngle + (overAngle - finalAngle) * easeOutQuad(u); // overshoot
  }
  const u = (t - OVER_END) / (1 - OVER_END);
  return overAngle + (finalAngle - overAngle) * easeOutCubic(u); // spring back to alignment
}

/**
 * Stage 1 — 3D Cylindrical Drum Reel (slot-machine physics).
 * Phases: jolt (ease-in from rest) → cruise (high-velocity, max blur) →
 * ease-out (decelerate to target) → overshoot past target → spring-back
 * bounce into perfect alignment. Motion blur is derived from the
 * instantaneous angular velocity (delta-angle per frame), not linear progress.
 *
 * The container transform is owned entirely by the rAF loop (never React's
 * style prop) so re-renders never snap the reel back mid-spin.
 */
export default function CylinderReel({ target, roster, spin = 0, duration, onLock }) {
  const containerRef = useRef(null);
  const faceRefs = useRef([]);
  const rafRef = useRef(null);
  const startRef = useRef(null);
  const prevAngleRef = useRef(0);

  const step = 360 / FACES;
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
    const spins = 4;
    const finalAngle = -(spins * 360) - targetIndex * step; // exact alignment
    startRef.current = null;
    prevAngleRef.current = 0;

    const tick = (ts) => {
      if (startRef.current === null) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / duration, 1);
      const angle = reelAngle(progress, finalAngle, step);
      const velocity = Math.abs(angle - prevAngleRef.current); // deg / frame
      prevAngleRef.current = angle;

      const c = containerRef.current;
      if (c) {
        c.style.transform = `rotateX(${angle}deg)`;
        // Velocity-driven vertical motion blur; clears as the reel settles.
        const blur = Math.min(6, velocity * 0.2);
        c.style.filter = blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : 'blur(0px)';
        faceRefs.current.forEach((el, k) => {
          if (!el) return;
          el.style.opacity = faceOpacity(k * step, angle).toFixed(3);
        });
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        if (c) {
          c.style.transform = `rotateX(${finalAngle}deg)`;
          c.style.filter = 'blur(0px)';
        }
        faceRefs.current.forEach((el, k) => {
          if (el) el.style.opacity = faceOpacity(k * step, finalAngle).toFixed(3);
        });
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