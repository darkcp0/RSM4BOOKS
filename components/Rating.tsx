import { Star } from 'lucide-react';
import { fmtCount } from '@/lib/catalog';

export default function Rating({
  value,
  count,
  size = 12,
  showCount = true,
}: {
  value: number;
  count?: number;
  size?: number;
  showCount?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gold">
      <Star size={size} className="fill-gold" strokeWidth={0} />
      <span dir="ltr">{value.toFixed(1)}</span>
      {showCount && typeof count === 'number' && count > 0 && (
        <span className="font-medium text-muted">({fmtCount(count)})</span>
      )}
    </span>
  );
}
