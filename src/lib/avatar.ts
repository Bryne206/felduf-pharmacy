// Shared by server and client components.
export function avatarUrl(key: string | null | undefined) {
  if (!key) return null;
  const name = key.startsWith("staff/") ? key.slice("staff/".length) : null;
  return name ? `/admin/avatars/${name}` : null;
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
