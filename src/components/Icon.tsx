// 線画アイコン。絵文字は OS ごとに見た目と色が変わるため使わない。
// 意味は親のボタンの aria-label が持つので、アイコン自体は読み上げ対象から外す
const PATHS = {
  shuffle: "M2 6h4l12 12h4M2 18h4l4-4M14 10l4-4h4M19 3l3 3-3 3M19 15l3 3-3 3",
  close: "M5 5l14 14M19 5L5 19",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  unlock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.7-1.5",
  expand: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
  shrink: "M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6",
} as const;

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
