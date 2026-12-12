export function CardSkeleton() {
  return (
    <div className="w-[146px] shrink-0 sm:w-[164px]">
      <div className="skeleton aspect-[2/3] rounded-xl" />
      <div className="skeleton mt-2 h-3 w-11/12 rounded" />
      <div className="skeleton mt-1.5 h-2.5 w-2/3 rounded" />
    </div>
  );
}

export function RowSkeleton({ title }: { title?: string }) {
  return (
    <section className="mt-8">
      <div className="mb-3 px-4 sm:px-6">
        <div className="skeleton h-5 w-40 rounded" />
        {title && <span className="sr-only">{title}</span>}
      </div>
      <div className="flex gap-3 overflow-hidden px-4 sm:gap-4 sm:px-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative h-[62vh] min-h-[420px] w-full overflow-hidden">
      <div className="skeleton absolute inset-0" />
      <div className="absolute bottom-10 right-4 max-w-xl space-y-3 sm:right-6">
        <div className="skeleton h-8 w-64 rounded" />
        <div className="skeleton h-3 w-full rounded" />
        <div className="skeleton h-3 w-4/5 rounded" />
        <div className="skeleton h-10 w-52 rounded-full" />
      </div>
    </div>
  );
}

export function GridSkeleton({ n = 12 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}>
          <div className="skeleton aspect-[2/3] rounded-xl" />
          <div className="skeleton mt-2 h-3 w-11/12 rounded" />
          <div className="skeleton mt-1.5 h-2.5 w-2/3 rounded" />
        </div>
      ))}
    </div>
  );
}
