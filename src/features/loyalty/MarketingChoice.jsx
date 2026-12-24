import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { apiClient } from '../../services/apiClient'
import { customerUpdated } from '../customers/customersSlice'
import Button from '../../components/Button'

export default function MarketingChoice({ entry }) {
  const dispatch = useDispatch()
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const { customer, business } = entry
  const enabled = customer.marketingSms === true
  async function change() {
    setSaving(true)
    try {
      const saved = await apiClient('/portal/wallet/' + customer.id + '/marketing', {
        method: 'PATCH', body: { enabled: !enabled },
      })
      dispatch(customerUpdated({ id: customer.id, marketingSms: saved.enabled }))
      setMessage(saved.enabled ? 'Opted in for this café.' : 'Opted out for this café.')
    } catch {
      setMessage('Could not confirm your choice. Refresh your wallet and check your linked number.')
    } finally {
      setSaving(false)
    }
  }
  return <section className="card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
    <div className="min-w-0 flex-auto basis-64">
      <h2 className="font-display text-2xl wrap-anywhere">SMS from {business.name}</h2>
      <p className="mt-2 max-w-xl text-sm">Allow this café to text your linked mobile number about offers and loyalty reminders. Optional. Turn off anytime here. Your stamps, rewards and login codes stay the same.</p>
      <p className="mt-2 text-sm font-medium" role="status">{message || (enabled ? 'SMS offers on' : 'SMS offers off')}</p>
    </div>
    <Button loading={saving} variant={enabled ? 'secondary' : 'primary'} onClick={change}>
      {enabled ? 'Turn off SMS offers' : 'Allow SMS offers'}
    </Button>
  </section>
}
