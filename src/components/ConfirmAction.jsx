import Button from './Button'
import Modal from './Modal'
import useSave from '../hooks/useSave'

export default function ConfirmAction({ title, action, onClose, onConfirm, children, danger = false }) {
  const { saving, error, run } = useSave()
  return (
    <Modal
      open
      size="sm"
      title={title}
      onClose={onClose}
      busy={saving}
      error={error}
      footer={
        <>
          <Button variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={saving} onClick={() => run(onConfirm)}>
            {action}
          </Button>
        </>
      }
    >
      <p className="text-sm text-espresso-600 dark:text-cream-200">{children}</p>
    </Modal>
  )
}
