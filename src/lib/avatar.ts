// Shared by server and client components.
export function avatarUrl(key: string | null | undefined) {
  if (!key) return null;
  if (key.startsWith("staff/")) return `/admin/avatars/${key.slice("staff/".length)}`;
  if (key.startsWith("customers/")) return `/account/photo/${key.slice("customers/".length)}`;
  return null;
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}
