"use client";

import { OPEN_INSTALL_EVENT, useInstallAvailable } from "./InstallPrompt";

// Footer link that reopens the install card. Shown only where installing works.
export default function InstallLink({ className }: { className?: string }) {
  const available = useInstallAvailable();
  if (!available) return null;
  return (
    <li>
      <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_INSTALL_EVENT))}>
        Install the app
      </button>
    </li>
  );
}
