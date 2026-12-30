import {
  savedProductKey,
  useWishlist,
  type SavedProduct,
} from '@/stores/useWishlist'
import { Heart } from 'lucide-react'
import { useToast } from './Toast'

export function WishlistButton({
  item,
  name,
  compact = false,
}: {
  item: SavedProduct
  name: string
  compact?: boolean
}) {
  const key = savedProductKey(item)
  const saved = useWishlist((state) =>
    state.items.some((entry) => savedProductKey(entry) === key),
  )
  const setSaved = useWishlist((state) => state.setSaved)
  const toast = useToast()

  return (
    <button
      type="button"
      className={
        compact ? 'wishlist-toggle' : 'button secondary wishlist-action'
      }
      aria-label={`Wishlist for ${name}`}
      aria-pressed={saved}
      onClick={() => {
        setSaved(item, !saved)
        toast(saved ? 'Removed from your wishlist' : 'Saved to your wishlist')
      }}
    >
      <Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden />
      {!compact && 'Wishlist'}
    </button>
  )
}
