export function PixelShieldIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 3h16v8c0 5.2-3.4 8.7-8 10-4.6-1.3-8-4.8-8-10V3z"
        fill="#6C42C8"
        stroke="#E9D8FD"
        strokeWidth="1.75"
        strokeLinejoin="miter"
      />
      <path d="M11 6h2v4h3v2h-3v6h-2v-6H8v-2h3V6z" fill="#FBBF24" />
    </svg>
  );
}

export function PixelSwordIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M19 3l-8 8-2-2-2 2 2 2-4 4 2 2 4-4 2 2 2-2-2-2 8-8V3h-2z"
        fill="currentColor"
      />
    </svg>
  );
}
