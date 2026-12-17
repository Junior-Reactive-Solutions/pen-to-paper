interface NibMarkProps {
  className?: string;
  title?: string;
}

/** The Pen to Paper nib. Drawn with currentColor so it follows the theme. */
export function NibMark({ className, title }: NibMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d="M32 6 L43 27 C43 34 38.500 39 32 42 C25.500 39 21 34 21 27 Z" fill="currentColor" />
      <path d="M32 6 V33" stroke="var(--page)" strokeWidth="2.400" strokeLinecap="round" />
      <circle cx="32" cy="29" r="2.800" fill="var(--page)" />
      <path
        d="M14 52 C23 46 38 58 50 51"
        fill="none"
        stroke="var(--blush)"
        strokeWidth="3.200"
        strokeLinecap="round"
      />
    </svg>
  );
}
