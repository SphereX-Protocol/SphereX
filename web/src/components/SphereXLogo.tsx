"use client";

import { useId, type ComponentPropsWithoutRef } from "react";

export function SphereXLogo({
  className = "h-5 w-5",
  "aria-hidden": ariaHidden = true,
  ...rest
}: ComponentPropsWithoutRef<"svg">) {
  const uid = useId().replace(/:/g, "");
  const maskId = `sx-logo-${uid}`;

  return (
    <svg
      {...rest}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden={ariaHidden}
      className={className}
    >
      <defs>
        <mask id={maskId}>
          <rect width="100" height="100" fill="#fff" />
          {/* Tilted central almond eye */}
          <path
            d="M 60.4 20.8 C 48.0 31.8, 39.2 54.0, 40.6 79.4 C 52.6 67.6, 61.0 46.2, 60.4 20.8 Z"
            fill="#000"
          />
          {/* Left main sweeping crescent */}
          <path
            d="M 41.2 19.6 C 20.4 34.0, 10.6 58.0, 13.8 92.0 L 20.2 92.0 C 16.4 61.0, 22.8 37.8, 41.2 19.6 Z"
            fill="#000"
          />
          {/* Right main sweeping crescent (180° symmetric) */}
          <path
            d="M 58.8 80.4 C 79.6 66.0, 89.4 42.0, 86.2 8.0 L 79.8 8.0 C 83.6 39.0, 77.2 62.2, 58.8 80.4 Z"
            fill="#000"
          />
          {/* Upper-left crescent */}
          <path
            d="M 52.4 9.0 C 29.0 10.8, 10.5 21.6, -2.0 39.5 L -2.0 47.5 C 12.2 26.8, 30.0 14.8, 52.4 9.0 Z"
            fill="#000"
          />
          {/* Lower-right crescent (180° symmetric) */}
          <path
            d="M 47.6 91.0 C 71.0 89.2, 89.5 78.4, 102.0 60.5 L 102.0 52.5 C 87.8 73.2, 70.0 85.2, 47.6 91.0 Z"
            fill="#000"
          />
        </mask>
      </defs>
      <circle cx="50" cy="50" r="49.5" fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  );
}
