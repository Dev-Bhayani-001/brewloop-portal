import { useState, useSyncExternalStore } from 'react'
import { Download } from 'lucide-react'
import Modal from '../../components/Modal'
import Button from '../../components/Button'
import { isInstalled, showInstallPrompt, watchInstall } from './install'

export default function InstallApp({ className = '' }) {
  const installed = useSyncExternalStore(watchInstall, isInstalled)
  const [guide, setGuide] = useState(false)
  if (installed || !window.isSecureContext || !('serviceWorker' in navigator)) return null

  return <>
    <button type="button" className={'flex min-h-10 items-center gap-2 text-sm font-medium ' + className}
      onClick={async () => { if (!await showInstallPrompt()) setGuide(true) }}>
      <Download className="size-4" /> Install BrewLoop
    </button>
    {guide && <Modal open title="Install BrewLoop" size="sm" onClose={() => setGuide(false)}
      footer={<Button onClick={() => setGuide(false)}>Done</Button>}>
      <div className="space-y-4 text-sm leading-relaxed">
        <p>Open BrewLoop from your home screen. You’ll need an internet connection to use it.</p>
        <section>
          <h3 className="font-semibold">iPhone or iPad</h3>
          <p>In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.</p>
        </section>
        <section>
          <h3 className="font-semibold">Android or computer</h3>
          <p>In Chrome, open the menu and choose Add to Home screen or Install BrewLoop. On a computer, look for the install icon in the address bar.</p>
        </section>
        <p>Already installed? Open BrewLoop from your apps.</p>
      </div>
    </Modal>}
  </>
}
