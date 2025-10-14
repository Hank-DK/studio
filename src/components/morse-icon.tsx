import type { SVGProps } from 'react';

const MorseIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path
      d="M4 24C6.38667 24 7.57333 18.6667 9.96 24C12.3467 29.3333 14.24 24 16.6267 24"
      stroke="hsl(var(--primary))"
      strokeOpacity="0.8"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16.6267 24H21"
      stroke="hsl(var(--primary))"
      strokeOpacity="0.8"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="26" cy="24" r="2" fill="hsl(var(--accent))" />
    <rect x="31" y="22" width="8" height="4" rx="2" fill="hsl(var(--accent))" />
    <circle cx="42" cy="24" r="2" fill="hsl(var(--accent))" />
  </svg>
);

export default MorseIcon;
