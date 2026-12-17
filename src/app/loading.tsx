import Spinner from "@/components/Spinner";

// Shown straight away while any page is loading, so clicks never feel dead.
export default function Loading() {
  return (
    <div className="container-page grid place-items-center py-32 text-brand">
      <Spinner className="h-8 w-8" />
    </div>
  );
}
