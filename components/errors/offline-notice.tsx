"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Discreet notice while the device has no connection (no redirect: nothing would load). */
export function OfflineNotice() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex justify-center px-4 pb-4">
      {!online && (
        <p className="bg-nuit px-5 py-3 text-center text-sm text-ivoire">
          Vous êtes hors ligne. Vos actions reprendront au retour de la connexion.
        </p>
      )}
    </div>
  );
}
