"use client";

export function BackgroundGlow() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#080a09]">
      <div
        className="absolute inset-x-0 top-0 h-[75vh]"
        style={{
          background:
            "radial-gradient(ellipse 90% 55% at 50% -8%, rgba(34,197,94,0.16), transparent 58%), radial-gradient(ellipse 45% 40% at 82% 12%, rgba(16,130,67,0.1), transparent 50%)",
        }}
      />
    </div>
  );
}
