// Shown instantly while the shop loads, shaped like the real page.
export default function ShopLoading() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Loading products">
      <div className="skeleton h-9 w-56" />
      <div className="skeleton mt-2 h-4 w-24" />
      <div className="mt-6 grid gap-5 lg:mt-8 lg:grid-cols-[260px_1fr] lg:gap-8">
        <div className="skeleton hidden h-96 lg:block" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="skeleton aspect-square !rounded-none" />
              <div className="space-y-2 p-4">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
