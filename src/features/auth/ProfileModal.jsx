import { useState } from 'react'
import { useSelector } from 'react-redux'

import Avatar from '../../components/Avatar'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import { selectCurrentUser } from '../../app/selectors'
import { ROLE_LABELS } from '../../utils/permissions'
import ChangePasswordModal from './ChangePasswordModal'

export default function ProfileModal({ onClose }) {
  const user = useSelector(selectCurrentUser)
  const [changingPassword, setChangingPassword] = useState(false)
  const [passwordChanged, setPasswordChanged] = useState(false)
  if (!user) return null
  const otpOnly = user.role === 'customer' && user.email?.endsWith('@wallet.invalid')

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="My account"
      footer={<Button onClick={onClose}>Done</Button>}
    >
      <div className="flex items-center gap-4">
        <Avatar name={user.name} src={user.avatar} size="lg" />
        <div className="min-w-0 wrap-anywhere">
          <p className="font-semibold">{user.name}</p>
          <p className="text-sm text-espresso-500">{ROLE_LABELS[user.role]}</p>
        </div>
      </div>
      <dl className="my-5 space-y-3 text-sm wrap-anywhere">
        {user.phone && <div><dt className="text-espresso-500">Mobile</dt><dd>{user.phone}</dd></div>}
        {!otpOnly && user.email && <div><dt className="text-espresso-500">Email</dt><dd>{user.email}</dd></div>}
      </dl>
      <p className="mb-4 text-sm text-espresso-500">
        {otpOnly
          ? 'Use your original mobile number to recover your wallet at any participating café.'
          : 'Contact your administrator if your sign-in details need updating.'}
      </p>
      {!otpOnly && <Button variant="secondary" onClick={() => setChangingPassword(true)}>Change password</Button>}
      {passwordChanged && <p role="status" className="mt-3 text-sm text-leaf-700 dark:text-emerald-300">Password updated.</p>}
      {changingPassword && (
        <ChangePasswordModal
          onClose={() => setChangingPassword(false)}
          onChanged={() => {
            setChangingPassword(false)
            setPasswordChanged(true)
          }}
        />
      )}
    </Modal>
  )
}
