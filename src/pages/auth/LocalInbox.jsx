import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import Button from '../../components/Button'
import { access } from '../../features/auth/access'

export default function LocalInbox() {
  const [messages, setMessages] = useState(null)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let current = true
    const refresh = () => setRevision(n => n + 1)
    access.inbox().then(data => { if (current) setMessages(data) }).catch(() => { if (current) setMessages(false) })
    window.addEventListener('focus', refresh)
    return () => { current = false; window.removeEventListener('focus', refresh) }
  }, [revision])
  return <main className="mx-auto max-w-2xl px-5 py-10">
    <Link to="/login" className="text-sm underline">Back to BrewLoop</Link>
    <h1 className="display-title mt-8 text-5xl">Local inbox</h1>
    <p className="my-4 text-sm">Development only. No real emails were sent. Use the latest message for each request.</p>
    <Button icon={RefreshCw} onClick={() => setRevision(n => n + 1)}>Refresh</Button>
    <div className="mt-6 space-y-3">
      {messages === false ? 'Inbox unavailable.' : messages === null ? 'Loading…' : !messages.length ? 'No messages yet.' :
        messages.map(m => <a key={m.url} href={m.url} target="_blank" rel="noreferrer" className="card block p-5">
          <p className="text-xs">{new Date(m.sent).toLocaleString()}</p>
          <h2 className="mt-2 font-semibold">{m.subject} ↗</h2>
          <p className="text-sm break-all">{m.to}</p>
        </a>)}
    </div>
  </main>
}
