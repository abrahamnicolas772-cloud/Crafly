export function SectionWash({
  intensity = 0.14,
  at = "50% 50%",
}: {
  intensity?: number;
  at?: string;
}) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        background: `radial-gradient(ellipse 70% 80% at ${at}, rgba(225,29,72,${intensity}), transparent 68%)`,
      }}
    />
  );
}
