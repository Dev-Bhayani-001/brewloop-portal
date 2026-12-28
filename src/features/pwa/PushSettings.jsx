import { useState } from 'react'
import { BellRing } from 'lucide-react'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import { apiClient, getToken } from '../../services/apiClient'
import { readPush, savePush } from './push'

const labels = {
  reward: ['New rewards', 'When you earn a reward at a café in your wallet.'],
  expiry: ['Expiring offers', 'Offers ending today or tomorrow at any café in your wallet. Separate from SMS.'],
  stock: ['Low inventory', 'When an item needs reordering, reaches its urgent level or runs out.'],
  security: ['Suspicious activity', 'When a new security alert needs review.'],
}

export default function PushSettings() {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(null)
  const [topics, setTopics] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const token = getToken()
  function post(action, body) {
    if (!token || token !== getToken()) throw new Error('Your session changed. Please sign in again.')
    return apiClient('/push/' + action, { method: 'POST', body })
  }

  async function load() {
    setOpen(true)
    setSettings(null)
    setSaved(false)
    setError('')
    try {
      const values = await readPush(post)
      setSettings(values)
      setTopics(values.topics || [])
    } catch {
      setError('Couldn’t load notification settings. Check your connection and try again.')
    }
  }

  async function save() {
    setBusy(true)
    setError('')
    try {
      await savePush(settings, topics, post)
      setSaved(true)
    } catch (err) {
      setError(err.name === 'Error' ? err.message : 'Couldn’t save alerts. Check your browser permissions and connection.')
    } finally {
      setBusy(false)
    }
  }

  const close = () => setOpen(false)
  const changed = settings?.topics && (topics.length !== settings.topics.length || topics.some(t => !settings.topics.includes(t)))
  return <>
    <button type="button" onClick={load}
      className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-sm font-medium text-cream-300 hover:bg-white/5 hover:text-cream-50">
      <BellRing className="size-4" /> Push notifications
    </button>
    {open && <Modal open title="Push notifications" size="sm" onClose={close} busy={busy} error={error}
      footer={saved || settings?.help ? <Button onClick={close}>Done</Button> : !settings ?
        error && <Button onClick={load}>Try again</Button> : <>
          <Button variant="ghost" onClick={close} disabled={busy}>Cancel</Button>
          <Button onClick={save} loading={busy} disabled={busy || !changed || (!settings.publicKey && topics.length > 0)}>
            {topics.length || !settings.topics.length ? 'Save alerts' : 'Turn off alerts'}
          </Button>
        </>}>
      <div className="space-y-3 text-sm leading-relaxed">
        {saved ? <p role="status">{topics.length ? 'Your alerts are on for this browser.' : 'Alerts are off for this browser.'}</p>
          : settings?.help ? <p>{settings.help}</p>
          : !settings ? !error && <p role="status">Checking this browser…</p>
          : <>
            <p>Choose what can appear on your lock screen. Use a personal device.</p>
            {settings.choices.map(topic => <label key={topic}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-cream-200 p-3 has-checked:border-roast-500 dark:border-white/20">
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-roast-600"
                checked={topics.includes(topic)} disabled={busy}
                onChange={e => setTopics(e.target.checked ? [...topics, topic] : topics.filter(t => t !== topic))} />
              <span><strong className="block">{labels[topic][0]}</strong>{labels[topic][1]}</span>
            </label>)}
            <p className="text-xs leading-relaxed">Alerts last until sign-out or session expiry. Clear all choices to turn them off. Saving replaces any other account’s alerts in this browser.</p>
            {!settings.publicKey && <p>Delivery is paused. You can still turn off all alerts.</p>}
          </>}
      </div>
    </Modal>}
  </>
}
