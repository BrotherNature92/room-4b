import type { CSSProperties } from 'react';

export type IconName =
  | 'pause'
  | 'play'
  | 'step'
  | 'reset'
  | 'sliders'
  | 'close'
  | 'star'
  | 'heart'
  | 'spark';

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 18, strokeWidth = 2, className, style }: IconProps) {
  const shared = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
    className,
    style,
  };

  switch (name) {
    case 'pause':
      return (
        <svg {...shared}>
          <rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none" />
          <rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'play':
      return (
        <svg {...shared}>
          <path d="M8 5.5 L18.5 12 L8 18.5 Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'step':
      return (
        <svg {...shared}>
          <path d="M6 6 L14 12 L6 18 Z" fill="currentColor" stroke="none" />
          <rect x="16.5" y="6" width="2.5" height="12" rx="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'reset':
      return (
        <svg {...shared}>
          <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
          <path d="M4.5 4.5v4h4" />
        </svg>
      );
    case 'sliders':
      return (
        <svg {...shared}>
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h4M12 12h8" />
          <circle cx="15" cy="7" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="9" cy="17" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="10" cy="12" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'close':
      return (
        <svg {...shared}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case 'star':
      return (
        <svg {...shared}>
          <path
            d="M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17.1 6.6 20l1.1-5.9L3.2 9.6l6.1-.8z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      );
    case 'heart':
      return (
        <svg {...shared}>
          <path
            d="M12 20s-7.2-4.4-7.2-9.5A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.2 2.8C19.2 15.6 12 20 12 20z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      );
    case 'spark':
    default:
      return (
        <svg {...shared}>
          <path
            d="M12 2.8l1.9 5.6 5.7 1.9-5.7 1.9-1.9 5.6-1.9-5.6-5.7-1.9 5.7-1.9z"
            fill="currentColor"
            stroke="none"
          />
          <path d="M19 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}
