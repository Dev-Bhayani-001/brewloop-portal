import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Check } from 'lucide-react'
import Button from '../../components/Button'
import LoyaltyCard from '../../components/LoyaltyCard'
import ImageCropModal from '../../components/ImageCropModal'
import { tones } from '../../utils/brand'
import { IMAGE_TYPES, imageFileError } from '../../utils/image'
import { settingsApi } from '../../services/apiClient'
import { brandSaved } from '../auth/authSlice'
import { otpEnabled } from '../auth/localOtp'

export default function BrandEditor({ business }) {
  const dispatch = useDispatch()
  const [changes, setChanges] = useState({})
  const [crop, setCrop] = useState(null)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const preview = { ...business, ...changes }
  const dirty = Object.keys(changes).some(key => changes[key] !== business[key])
  function change(key, value) {
    setChanges(old => ({ ...old, [key]: value }))
    setStatus('')
  }
  async function save(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const saved = await settingsApi.updateBusiness(changes)
      dispatch(brandSaved(saved))
      setChanges({})
      setStatus('Saved. Existing cards update when the wallet reopens.')
    } catch {
      setStatus('Could not save. Your changes are still here. Try again.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <section className="card mb-6 grid items-center gap-7 p-5 sm:p-7 lg:grid-cols-2">
      <form onSubmit={save} className="min-w-0">
        <h2 className="display-title text-3xl">Café branding</h2>
        <p className="mt-1 text-sm opacity-75">Make your cards, join page and counter poster feel like your café.</p>
        <fieldset disabled={saving} className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-full border border-current/25 px-4 py-2 text-sm font-medium focus-within:ring-2">
              {preview.logoUrl ? 'Change logo' : 'Upload logo'}
              <input className="sr-only" type="file" accept={IMAGE_TYPES.join(',')} onChange={e => {
                const file = e.target.files[0]
                e.target.value = ''
                if (!file) return
                const error = imageFileError(file)
                if (error) setStatus(error)
                else setCrop(file)
              }} />
            </label>
            {preview.logoUrl ? <Button variant="ghost" onClick={() => change('logoUrl', null)}>Remove</Button>
              : <span className="text-xs opacity-70">PNG, JPG or WebP up to 10 MB</span>}
          </div>
          <div role="group" aria-label="Card colour" className="flex flex-wrap gap-2">
            {tones.map(tone => <button type="button" key={tone} title={tone} aria-label={tone}
              aria-pressed={preview.tone === tone} onClick={() => change('tone', tone)}
              className={'tone-' + tone + ' grid size-10 place-items-center rounded-full bg-[var(--tone-glow)] text-white aria-pressed:ring-2 aria-pressed:ring-espresso-500 aria-pressed:ring-offset-2'}>
              {preview.tone === tone && <Check className="size-5 rounded-full bg-black/40" />}
            </button>)}
          </div>
          <label className="block text-sm font-medium">Tagline
            <span className="float-right text-xs opacity-60">{preview.tagline?.length || 0}/64</span>
            <input className="mt-2 w-full rounded-xl border border-current/20 bg-transparent p-3" maxLength={64}
              value={preview.tagline ?? ''} placeholder="Your neighbourhood coffee ritual"
              onChange={e => change('tagline', e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={saving} disabled={!dirty} variant="accent">Save branding</Button>
            {dirty && <Button variant="ghost" onClick={() => { setChanges({}); setStatus('') }}>Discard</Button>}
          </div>
        </fieldset>
        <p role="status" className="mt-2 text-sm">{status}</p>
      </form>
      <div className="mx-auto w-full max-w-md min-w-0">
        <p className="eyebrow mb-3">Card preview</p>
        <LoyaltyCard compact business={preview} customerName="Dhruv" cardNumber={business.cardPrefix + '-0000'} />
        {otpEnabled && <Button className="mt-4" variant="secondary" to="/launch">View saved poster →</Button>}
      </div>
      {crop && <ImageCropModal file={crop} onCancel={() => setCrop(null)}
        onCrop={url => { change('logoUrl', url); setCrop(null) }} />}
    </section>
  )
}
