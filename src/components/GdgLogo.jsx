/**
 * Vector GDG bracket logo in the four Google brand colours.
 */
export default function GdgLogo({ size = 28 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 32L24 48"
        stroke="var(--google-blue)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M24 16L9 32"
        stroke="var(--google-red)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M55 32L40 48"
        stroke="var(--google-yellow)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M40 16L55 32"
        stroke="var(--google-green)"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}
