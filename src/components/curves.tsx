/** Cream paper with a few large curves. A veil sits over it and lifts as decisions are settled. */
export function Curves({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1000 420" preserveAspectRatio="xMaxYMin slice" className={className}>
      <defs>
        <linearGradient id="cv1" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#f0e7dd" stopOpacity="0" /><stop offset="1" stopColor="#8d96a5" stopOpacity=".55" /></linearGradient>
        <linearGradient id="cv2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffaf3" /><stop offset="1" stopColor="#d9cbbd" stopOpacity=".5" /></linearGradient>
        <linearGradient id="cv3" x1="0" y1="1" x2=".8" y2="0"><stop offset="0" stopColor="#e4d8cb" stopOpacity=".2" /><stop offset="1" stopColor="#5b6678" stopOpacity=".55" /></linearGradient>
      </defs>
      <path d="M420 420C470 210 610 60 860 0H1000V420Z" fill="url(#cv2)" />
      <path d="M560 420C600 230 720 90 1000 20V0H820C620 70 480 220 450 420Z" fill="url(#cv1)" />
      <path d="M740 420C770 270 850 150 1000 80V250C930 290 880 350 865 420Z" fill="url(#cv3)" />
    </svg>
  );
}
