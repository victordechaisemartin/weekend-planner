export default function Mascot({
  size = 48,
  awake = false,
  className,
}: {
  size?: number;
  awake?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden className={className}>
      <path
        d="M37 17A18 18 0 1 0 37 35A14 14 0 0 1 37 17Z"
        fill="#F6C445"
        stroke="#3D1C10"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {awake ? (
        <>
          <circle cx="13" cy="21" r="2" fill="#3D1C10" />
          <circle cx="18" cy="28" r="2" fill="#3D1C10" />
        </>
      ) : (
        <>
          <path d="M10 21a3 3 0 0 0 6 0" stroke="#3D1C10" strokeWidth={2.5} strokeLinecap="round" fill="none" />
          <path d="M15 28a3 3 0 0 0 6 0" stroke="#3D1C10" strokeWidth={2.5} strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
  );
}
