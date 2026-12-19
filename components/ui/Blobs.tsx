export default function Blobs() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden>
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-cream opacity-70" />
      <div className="absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-cream opacity-60" />
      <div className="absolute top-1/2 -right-24 w-64 h-64 rounded-full bg-cream opacity-50" />
    </div>
  );
}
