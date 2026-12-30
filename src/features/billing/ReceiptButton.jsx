import { useContext, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Printer, ReceiptText } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import PrintCopy from '../../components/PrintCopy'
import { selectCurrentBusiness } from '../../app/selectors'
import PaymentDetails from './PaymentDetails'
import { billingApi } from '../../services/apiClient'
import { localOtp, otpEnabled } from '../auth/localOtp'
import { money } from '../inventory/costs'
import { ReceiptClaims } from './receiptClaims'

const at = value => new Date(value).toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
})

function Receipt({ data, cafe, claimCode }) {
  const link = window.location.origin + '/join#' + claimCode
  const claim = data.receiptClaim
  const claimLink = claim && window.location.origin + '/join/' + cafe.id + '#receipt-' + claim.code
  return <article className="mx-auto max-w-[76mm] space-y-3 bg-white px-3 py-4 text-sm text-black wrap-anywhere">
    <header className="text-center">
      <h2 className="display-title text-2xl">{cafe.name}</h2>
      <p>{cafe.city} · #{data.id.slice(0, 8).toUpperCase()}</p>
      <p className="text-xs">{at(data.createdAt)} IST</p>
      {data.walkIn && <p className="text-xs">Walk-in</p>}
    </header>
    <ul className="space-y-2 border-y border-dashed border-black/40 py-3">
      {data.lines.map(line => <li key={line.id} className="flex justify-between gap-2">
        <span>{line.quantity} × {line.name}<small className="block">{money(line.unitPrice)} each{line.returned > 0 && ` · ${line.returned} returned`}</small></span>
        <span className="shrink-0 tabular">{money(line.lineTotal)}</span>
      </li>)}
    </ul>
    <div>
      <p className="flex justify-between">Subtotal <span>{money(data.subtotal)}</span></p>
      {data.discount > 0 && <p className="flex justify-between">Reward <span>−{money(data.discount)}</span></p>}
      <PaymentDetails bill={data} />
      <p className="mt-1 flex justify-between text-lg font-bold">Total <span>{money(data.total)}</span></p>
    </div>
    {claim && <section className="break-inside-avoid border-t border-dashed border-black/40 pt-3 text-center">
      <h3 className="text-base font-bold">Claim up to {claim.stamps} {claim.stamps === 1 ? 'stamp' : 'stamps'}</h3>
      <p className="mt-1 text-xs">Scan to join or add this bill to your wallet.</p>
      <QRCodeSVG className="mx-auto" size={172} value={claimLink} level="M" marginSize={4} title="Claim stamps for this purchase" />
      <a href={claimLink} target="_blank" rel="noopener noreferrer" className="font-semibold underline print:hidden">Claim this purchase</a>
      <p className="mt-1 text-xs">One visit stamp per offer per day. Use once before {at(claim.until)} IST while offers are active.</p>
      <p className="text-xs">Keep this QR private. The first verified phone claims the bill.</p>
    </section>}
    {claimCode && <section className="break-inside-avoid border-t border-dashed border-black/40 pt-3 text-center">
      <h3 className="font-bold">Keep your stamps</h3>
      <p className="text-xs">Scan and verify the mobile number used at the counter.</p>
      <QRCodeSVG className="mx-auto" size={152} value={link} level="M" marginSize={4} title="Activate your wallet" />
      <a href={link} target="_blank" rel="noopener noreferrer" className="font-semibold underline print:hidden">Open wallet activation</a>
      <p className="mt-1 text-xs">Or enter this private code at {window.location.host}/join</p>
      <p className="font-mono text-sm font-bold">{claimCode.match(/.{4}/g).join(' ')}</p>
      <p className="text-xs">Use once before {at(data.claimUntil)} IST.</p>
    </section>}
    <p className="text-center text-xs">Thank you for visiting {cafe.name}.</p>
  </article>
}

export default function ReceiptButton({ bill, receiptClaim }) {
  const cafe = useSelector(selectCurrentBusiness)
  const claims = useContext(ReceiptClaims)
  const [open, setOpen] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!receipt?.claimCode && !receipt?.receiptClaim) return
    const until = receipt.receiptClaim?.until ?? receipt.claimUntil
    const timer = setTimeout(() => setReceipt(current => current && ({ ...current, claimCode: null, receiptClaim: null })),
      Math.max(0, Date.parse(until) - Date.now()))
    return () => clearTimeout(timer)
  }, [receipt])

  async function prepare() {
    if (busy) return
    setReceipt(null)
    setBusy(true)
    setError('')
    setOpen(true)
    try {
      const code = bill.customerId && otpEnabled && claims?.read(bill.customerId)
      const data = await billingApi.receipt(bill.id, code || undefined)
      setReceipt({
        ...data,
        walkIn: bill.customerId === null,
        receiptClaim: otpEnabled && data.walkIn && !data.refunds?.length && Date.parse(receiptClaim?.until) > Date.now() ? receiptClaim : null,
        claimCode: Date.parse(data.claimUntil) > Date.now() ? code : null,
      })
    } catch (err) {
      setError(err.message || 'Could not open the receipt. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const close = () => { setOpen(false); setReceipt(null) }
  const content = receipt && <Receipt data={receipt} cafe={cafe} claimCode={receipt.claimCode} />
  return <>
    <Button variant="secondary" size="sm" icon={ReceiptText} disabled={busy} onClick={prepare}>Receipt</Button>
    {open && <Modal open size="sm" title="Customer receipt" error={error} onClose={close}
      footer={<>
        <Button variant="ghost" onClick={close}>Done</Button>
        {error && <Button onClick={prepare}>Retry</Button>}
        {receipt && <Button icon={Printer} onClick={() => window.print()}>Print receipt</Button>}
      </>}>
      {busy && <p role="status">Preparing receipt…</p>}
      {content}
      {receipt && <PrintCopy>{content}</PrintCopy>}
      {receipt?.receiptClaim && <p className="mt-3 text-xs leading-5 opacity-80">Give this receipt directly to the guest. Keep extra copies private.</p>}
      {receipt && !receipt.walkIn && otpEnabled && <p className="mt-3 text-xs leading-5 opacity-80">
        {receipt.claimCode
          ? localOtp ? 'Local demo. Open the link in a new tab on this computer. No SMS will be sent.' : 'Hand the private code only to this customer.'
          : 'No private code on this copy. If a guest still needs to claim a card, ask a manager to verify the purchase and replace the code.'}
      </p>}
    </Modal>}
  </>
}
