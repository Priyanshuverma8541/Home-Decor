export default function PortraitPlaceholder({ initials }: { initials: string }) {
  return (
    <svg viewBox="0 0 320 400" role="img" aria-label="Photo placeholder. A professional photo will be added here." className="w-full max-w-xs border border-arch-steel/20">
      <rect width="320" height="400" fill="#0B1220" />
      {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} x1={i * 40} y1="0" x2={i * 40} y2="400" stroke="#B8C4D6" strokeOpacity=".08" />)}
      {Array.from({ length: 11 }, (_, i) => <line key={`h${i}`} x1="0" y1={i * 40} x2="320" y2={i * 40} stroke="#B8C4D6" strokeOpacity=".08" />)}
      <path d="M40 360V200h60v160M120 360V120h60v240M200 360V160h80v200" fill="none" stroke="#00E5FF" strokeWidth="2" />
      <text x="160" y="80" textAnchor="middle" fontFamily="Space Grotesk" fontSize="56" fill="#F5F7FA">{initials}</text>
      <text x="160" y="385" textAnchor="middle" fontFamily="IBM Plex Mono" fontSize="11" fill="#B8C4D6">Photo to be added</text>
    </svg>
  );
}
