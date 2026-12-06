// KlarMathe logo: a circle cut into quarters, one quarter (orange) slightly
// pulled out – "taking a part of the whole", the core idea of fractions.
export function Logo({ groesse = 40 }: { groesse?: number }) {
  return (
    <svg width={groesse} height={groesse} viewBox="0 0 48 48" aria-hidden="true" className="logo">
      <rect width="48" height="48" rx="12" fill="#fdf1e6" />
      {/* three quarters of the circle */}
      <path d="M21 27 L21 11 A16 16 0 1 0 37 27 Z" fill="#2f6f5e" />
      {/* the quarter that is "taken out" */}
      <path d="M25 23 L25 7 A16 16 0 0 1 41 23 Z" fill="#f08a3c" />
    </svg>
  );
}
