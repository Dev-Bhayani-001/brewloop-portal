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
        description="Join free and collect stamps with your first order.">
        <div className="flex flex-col items-center gap-4 text-center">
          <QRCodeSVG value={link} size={220} marginSize={4} title={'Join ' + cafe.name} />
          <a className="font-semibold underline" href={link} target="_blank" rel="noopener noreferrer">Open registration in a new tab</a>
          <p className="text-sm">{localOtp ? 'Local test only. Use this computer to open the link.' : 'Scan with your phone to register.'}</p>
        </div>
      </Modal>
    </>
  )
}
