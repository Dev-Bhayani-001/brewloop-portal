import CafeLogo from '../../components/CafeLogo'
import { cafeTone } from '../../utils/brand'
import { localOtp } from '../auth/localOtp'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { QrCode } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import { fetchCustomers } from './customersSlice'
import { selectCurrentBusiness } from '../../app/selectors'

export default function JoinQr() {
  const dispatch = useDispatch()
  const cafe = useSelector(selectCurrentBusiness)
  const [open, setOpen] = useState(false)
  if (!cafe) return null
  const link = window.location.origin + '/join/' + cafe.id
  return (
    <>
      <Button icon={QrCode} className="cursor-pointer" variant="secondary" onClick={() => setOpen(true)}>Join QR</Button>
      <Modal open={open} onClose={() => {
        setOpen(false)
        dispatch(fetchCustomers())
      }} size="sm" title={cafe.name}
        description="Join free to open your café card and see your receipts.">
        <div className="flex flex-col items-center gap-4 text-center">
          {(cafe.logoUrl || cafe.tagline) && (
            <div className={cafeTone(cafe) + ' wallet-surface flex w-full items-center justify-center gap-3 rounded-xl p-3 text-sm wrap-anywhere text-cream-50'}>
              <CafeLogo cafe={cafe} />{cafe.tagline}
            </div>
          )}
          <QRCodeSVG value={link} size={220} marginSize={4} title={'Join ' + cafe.name} />
          <a className="font-semibold underline" href={link} target="_blank" rel="noopener noreferrer">Open registration in a new tab</a>
          <p className="text-sm">{localOtp ? 'Local test only. Use this computer to open the link.' : 'Scan with your phone to register.'}</p>
        </div>
      </Modal>
    </>
  )
}
