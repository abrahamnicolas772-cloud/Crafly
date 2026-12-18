export function HeroBackdrop({ dim = false }: { dim?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{
      backgroundImage: "linear-gradient(rgba(203,255,218,.13) 1px, transparent 1px), linear-gradient(90deg, rgba(203,255,218,.13) 1px, transparent 1px), radial-gradient(ellipse at 8% 75%, #9acb9f 0%, transparent 43%), radial-gradient(ellipse at 78% 28%, #419872 0%, transparent 52%), linear-gradient(100deg,#52976e,#24674e 47%,#55a078)",
      backgroundSize: "64px 64px, 64px 64px, auto, auto, auto",
    }}>
      {dim && <div className="absolute inset-0 bg-[#031b12]/75" />}
    </div>
  );
}
