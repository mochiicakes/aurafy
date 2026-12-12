/* Brand mark: an eight-point sun star. Four long rays, four short ones. */
export const STAR_PATH = "M12.00 0.00 L13.03 9.51 L17.66 6.34 L14.49 10.97 L24.00 12.00 L14.49 13.03 L17.66 17.66 L13.03 14.49 L12.00 24.00 L10.97 14.49 L6.34 17.66 L9.51 13.03 L0.00 12.00 L9.51 10.97 L6.34 6.34 L10.97 9.51Z"
export default function Glint({ h = 18, className = '' }: { h?: number; className?: string }) {
  return <svg aria-hidden viewBox="0 0 24 24" width={h} height={h} className={className}><path fill="currentColor" d={STAR_PATH} /></svg>
}
