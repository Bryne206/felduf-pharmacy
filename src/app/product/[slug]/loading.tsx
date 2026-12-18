export default function ProductLoading() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Loading product">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="skeleton aspect-square" />
        <div className="space-y-4">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-10 w-3/4" />
          <div className="skeleton h-8 w-40" />
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
