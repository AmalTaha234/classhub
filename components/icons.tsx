// Small line icons (24px grid, stroke = current colour). Decorative: always aria-hidden.
type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, viewBox: "0 0 24 24", "aria-hidden": true };

export const BookIcon = ({ className = "size-5" }: P) => (
  <svg {...base} className={className}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /></svg>
);
export const TaskIcon = ({ className = "size-5" }: P) => (
  <svg {...base} className={className}><rect x="4" y="3" width="16" height="18" rx="2" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
);
export const SparkIcon = ({ className = "size-5" }: P) => (
  <svg {...base} className={className}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5" /></svg>
);
export const UserIcon = ({ className = "size-4" }: P) => (
  <svg {...base} className={className}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
);
export const ClockIcon = ({ className = "size-4" }: P) => (
  <svg {...base} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const PinIcon = ({ className = "size-4" }: P) => (
  <svg {...base} className={className}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
// Arrows sit in a span that turns round in Arabic (right-to-left), so "back" still points back.
export const ArrowIcon = ({ className = "size-4" }: P) => (
  <span aria-hidden className="inline-flex rtl:rotate-180"><svg {...base} className={className}><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
);
export const BackIcon = ({ className = "size-4" }: P) => (
  <span aria-hidden className="inline-flex rtl:rotate-180"><svg {...base} className={className}><path d="M19 12H5M11 18l-6-6 6-6" /></svg></span>
);
