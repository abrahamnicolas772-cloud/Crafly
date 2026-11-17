export function SectionBar() {
  return (
    <div className="relative px-5" aria-hidden>
      <div className="mx-auto h-px max-w-[1120px] bg-gradient-to-r from-transparent via-white/28 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-px w-1/2 max-w-lg bg-gradient-to-r from-transparent via-[#E11D48]/80 to-transparent" />
    </div>
  );
}
