import { useState } from 'react'
import ConfirmAction from '../../components/ConfirmAction'
import { useDispatch } from 'react-redux'
import { KeyRound, UserCheck, UserX } from 'lucide-react'

import Button from '../../components/Button'
import { toastShown } from '../ui/uiSlice'
import { updateMemberThunk } from './adminSlice'

/** Reset password (admin-driven "forgot password") and deactivate / reactivate. */
export default function MemberActions({ member, onPasswordReset }) {
  const dispatch = useDispatch()
  const isDeactivated = member.status === 'deactivated'

  const [action, setAction] = useState(null)
  const resetting = action === 'Reset password'
  const confirm = async () => {
    const status = isDeactivated ? (member.mustResetPassword ? 'invited' : 'active') : 'deactivated'
    const data = resetting ? { resetPassword: true } : { status }
    const result = await dispatch(updateMemberThunk({ id: member.id, data })).unwrap()
    setAction(null)
    if (resetting) onPasswordReset(result)
    else dispatch(toastShown(isDeactivated ? `${member.name} reactivated` : `${member.name} can no longer sign in`))
  }

  return (
    <div className="flex justify-end gap-1">
      {!isDeactivated && (
        <Button
          variant="ghost"
          size="sm"
          icon={KeyRound}
          onClick={() => setAction('Reset password')}
          title="Reset password"
          aria-label={`Reset password for ${member.name}`}
        >
          <span className="md:hidden xl:inline">Reset</span>
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        icon={isDeactivated ? UserCheck : UserX}
        onClick={() => setAction(isDeactivated ? 'Reactivate' : 'Deactivate')}
        title={isDeactivated ? 'Reactivate' : 'Deactivate'}
        aria-label={`${isDeactivated ? 'Reactivate' : 'Deactivate'} ${member.name}`}
      >
        <span className="md:hidden xl:inline">{isDeactivated ? 'Reactivate' : 'Deactivate'}</span>
      </Button>
      {action && (
        <ConfirmAction
          title={`${action} for ${member.name}?`}
          action={action}
          onClose={() => setAction(null)}
          onConfirm={confirm}
          danger={!isDeactivated}
        >
          {resetting
            ? 'Their current password will stop working. Share the new temporary password privately.'
            : isDeactivated ? 'This member will regain access to the café.' : 'This member will lose access to the café.'}
        </ConfirmAction>
      )}
    </div>
  )
}
