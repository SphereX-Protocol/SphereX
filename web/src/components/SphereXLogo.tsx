export function SphereXLogo({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Outer sovereign sphere meridian ring */}
      <circle
        cx="50"
        cy="50"
        r="38"
        stroke="currentColor"
        strokeWidth="7"
      />
      {/* Diagonal orbital X facets */}
      <path
        d="M27 27L73 73"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="square"
      />
      <path
        d="M73 27L27 73"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="square"
        strokeOpacity="0.55"
      />
      {/* Inner core node */}
      <circle cx="50" cy="50" r="7" fill="currentColor" />
    </svg>
  );
}
