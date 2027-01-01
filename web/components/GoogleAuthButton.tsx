"use client";

export function GoogleAuthButton() {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 py-1 text-[10px] uppercase tracking-[0.18em] text-white/30">
        <span className="h-px flex-1 bg-white/10" />
        <span>or continue with</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>
      <button
        type="button"
        disabled
        title="Google OAuth is not configured yet"
        className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white text-sm font-medium text-[#242424] transition hover:bg-[#f4f4f4] disabled:cursor-not-allowed disabled:opacity-75"
      >
        <GoogleMark />
        Continue with Google
      </button>
      <p className="text-center text-[10px] text-white/40">Google sign-in will activate after OAuth setup.</p>
    </div>
  );
}

function GoogleMark() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.12 7.14-10.2 7.14-17.56Z"/><path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.84 2.26-8.28 2.26-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}
