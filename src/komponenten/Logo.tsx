// KlarMathe logo "Klar sehen": a magnifying glass, one half of the lens coloured –
// looking closely makes mathematics clear ("klar").
export function Logo({ groesse = 40 }: { groesse?: number }) {
  return (
    <svg width={groesse} height={groesse} viewBox="0 0 48 48" aria-hidden="true" className="logo">
      <rect width="48" height="48" rx="12" fill="#fdf1e6" />
      <circle cx="21" cy="21" r="12" fill="#fff" stroke="#2f6f5e" strokeWidth="4" />
      <line x1="30" y1="30" x2="40" y2="40" stroke="#2f6f5e" strokeWidth="5" strokeLinecap="round" />
      {/* inside the lens: one half coloured – a fraction made visible */}
      <path d="M21 12.5 A8.5 8.5 0 0 0 21 29.5 Z" fill="#f08a3c" />
      <line x1="21" y1="11" x2="21" y2="31" stroke="#2f6f5e" strokeWidth="2" />
    </svg>
  );
}
