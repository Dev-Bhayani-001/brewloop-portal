export default function CafeLogo({ cafe, className = 'size-10' }) {
  if (!cafe?.logoUrl?.startsWith('data:image/jpeg;base64,/9j/')) return null
  return <img className={className + ' shrink-0 rounded-xl bg-white object-cover'} alt="" src={cafe.logoUrl} />
}
