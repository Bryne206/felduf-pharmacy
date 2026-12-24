"use client";

// A small dropdown that opens another list view as soon as it changes.
// It loads the page in full: router.push sometimes fetched the new view but never
// showed it, leaving the dropdown and the page out of step.
// Without JavaScript the surrounding form still works with its submit button.
export default function ViewSelect({
  name,
  value,
  options,
  base,
  label,
}: {
  name: string;
  value: string;
  options: { value: string; label: string }[];
  base: string;
  label: string;
}) {
  return (
    <select
      name={name}
      defaultValue={value}
      autoComplete="off"
      aria-label={label}
      className="input !w-[44%] shrink-0 !py-2 pr-8 text-sm font-medium sm:!w-52"
      onChange={(e) => {
        const v = e.currentTarget.value;
        window.location.assign(v ? `${base}?${name}=${encodeURIComponent(v)}` : base);
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
