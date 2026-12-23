import { Coffee, Gift } from 'lucide-react'

export default function StampCard({ cafe, drink, goal, count }) {
  return (
    <div className="w-full rounded-[1.65rem] bg-[#203f35] p-5 text-[#fff7df] shadow-[0_22px_38px_-18px_#25190788] sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <span className="text-[10px] font-semibold tracking-[.22em] uppercase">Regulars club</span>
        <Gift className="size-5 text-[#ffc38f]" />
      </div>
      <p className="mt-3 truncate font-display text-4xl leading-tight sm:text-5xl">{cafe.trim() || 'Your café'}</p>
      <div className="my-6 flex flex-wrap gap-2" aria-label={count + ' of ' + goal + ' stamps'}>
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} className={'grid size-8 min-[355px]:size-10 place-items-center rounded-full border border-dashed sm:size-12 ' +
            (i < count ? 'border-transparent bg-[#fbc193] text-[#203f35]' : 'border-cream-200/55 text-cream-200/80')}>
            {i < count ? <Coffee className="size-5" /> : i + 1}
          </span>
        ))}
      </div>
      <div className="flex justify-between gap-3 border-t border-white/25 pt-4 text-sm">
        <span className="truncate">{drink.trim() || 'Signature drink'} · Buy {goal}, get one free</span>
        <span className="shrink-0 font-mono">{count}/{goal}</span>
      </div>
    </div>
  )
}
