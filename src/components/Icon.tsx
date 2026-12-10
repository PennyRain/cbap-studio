import type { SVGProps } from 'react';

/** Bộ icon nét vẽ tay theo phong cách Lucide (stroke, không dùng emoji trong UI). */
const PATHS: Record<string, string[]> = {
  play: ['M6 4.5v15l13-7.5z'],
  pause: ['M7 4h3.5v16H7z', 'M13.5 4H17v16h-3.5z'],
  volume: ['M4 9v6h4l5 4V5L8 9H4z', 'M16 9a4.5 4.5 0 0 1 0 6', 'M18.5 6.5a8 8 0 0 1 0 11'],
  mic: ['M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z', 'M5 11a7 7 0 0 0 14 0', 'M12 18v3'],
  ear: ['M7 10a5 5 0 1 1 8.5 3.4c-.8 1.1-1.5 1.6-1.5 3a3.5 3.5 0 0 1-7 0', 'M10 10a2 2 0 1 1 3 1.7'],
  eye: ['M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  eyeOff: ['M4 4l16 16', 'M9.9 5.2A9.6 9.6 0 0 1 12 5c6 0 9.5 7 9.5 7a17.4 17.4 0 0 1-3.2 3.9', 'M6.6 6.6A16.9 16.9 0 0 0 2.5 12S6 19 12 19a9.7 9.7 0 0 0 4.4-1.1', 'M9.9 9.9a3 3 0 0 0 4.2 4.2'],
  check: ['M4 12.5l5 5L20 6.5'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  shuffle: ['M3 7h4l10 10', 'M3 17h4l2.5-2.5', 'M13.5 10.5L17 7', 'M17 7h4', 'M17 7V3', 'M14.5 4.5L17 7l2.5-2.5', 'M13.5 13.5L17 17', 'M17 17h4', 'M21 17v4', 'M21 13v-4'],
  flag: ['M5 21V4', 'M5 4h12l-2.5 4L17 12H5'],
  chevL: ['M14.5 5.5L8 12l6.5 6.5'],
  chevR: ['M9.5 5.5L16 12l-6.5 6.5'],
  refresh: ['M20 12a8 8 0 1 1-2.3-5.6', 'M20 3v4.5h-4.5'],
  book: ['M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z', 'M4 19a2 2 0 0 1 2-2h13'],
  pen: ['M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z'],
  globe: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3.5 9h17', 'M3.5 15h17', 'M12 3a13.5 13.5 0 0 1 0 18', 'M12 3a13.5 13.5 0 0 0 0 18'],
  layers: ['M12 3l9 5-9 5-9-5 9-5z', 'M3 13l9 5 9-5'],
  list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3.5 6h.01', 'M3.5 12h.01', 'M3.5 18h.01'],
  sparkle: ['M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z', 'M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z'],
  target: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'],
  lightbulb: ['M9 18h6', 'M10 21h4', 'M12 3a6 6 0 0 1 3.3 11c-.6.5-1 1.2-1 2H9.7c0-.8-.4-1.5-1-2A6 6 0 0 1 12 3z'],
  save: ['M5 3h12l4 4v14H5z', 'M8 3v5h9V3', 'M8 21v-7h8v7'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
  award: ['M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z', 'M8.5 14L7 21l5-3 5 3-1.5-7'],
  plus: ['M12 5v14', 'M5 12h14'],
  heart: ['M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z'],
  home: ['M4 11l8-7 8 7', 'M6 9.5V20h12V9.5', 'M10 20v-5h4v5'],
  sun: ['M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M12 2v2', 'M12 20v2', 'M4.9 4.9l1.4 1.4', 'M17.7 17.7l1.4 1.4', 'M2 12h2', 'M20 12h2', 'M4.9 19.1l1.4-1.4', 'M17.7 6.3l1.4-1.4'],
  mail: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M3.5 7l8.5 6 8.5-6'],
  bell: ['M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6', 'M10 20a2.2 2.2 0 0 0 4 0'],
  user: ['M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a8 8 0 0 1 15 0'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3.5 2'],
  bookOpen: ['M12 6c-2-1.5-4.5-2-8-2v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4c-3.5 0-6 .5-8 2z', 'M12 6v14'],
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18, className = '', strokeWidth = 1.8 }: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {(PATHS[name] ?? []).map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export type { SVGProps };
