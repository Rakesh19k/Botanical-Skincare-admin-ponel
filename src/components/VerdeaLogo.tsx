interface VerdeaLogoProps {
  size?: number;
  className?: string;
}

export function VerdeaLogo({ size = 28, className = '' }: VerdeaLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Circular dark botanical badge matching uploaded VERDÉA mark */}
      <circle cx="24" cy="24" r="23" fill="#293A25" />
      {/* Minimalist water droplet outline */}
      <path
        d="M24 11.5C24 11.5 14.5 22.8 14.5 28.5C14.5 33.75 18.75 38 24 38C29.25 38 33.5 33.75 33.5 28.5C33.5 22.8 24 11.5 24 11.5Z"
        stroke="#ECEFE6"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Central stem */}
      <path
        d="M24 38V24.5"
        stroke="#ECEFE6"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Left leaf */}
      <path
        d="M24 33.5C19 32.5 16 28.5 16 23.5C20.5 23.5 23.5 26.8 24 31.5"
        stroke="#ECEFE6"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23.5 31.5L18.2 26.2"
        stroke="#ECEFE6"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Right leaf */}
      <path
        d="M24 33.5C29 32.5 32 28.5 32 23.5C27.5 23.5 24.5 26.8 24 31.5"
        stroke="#ECEFE6"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24.5 31.5L29.8 26.2"
        stroke="#ECEFE6"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
