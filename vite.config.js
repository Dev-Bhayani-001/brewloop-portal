import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = loadEnv(mode, '.')
    if (env.VITE_LOCAL_MAIL === 'true' || env.VITE_MOCK_OTP === 'true')
      throw new Error('Disable mock OTP and local mail for builds')
    if (env.VITE_API_BASE_URL && env.VITE_API_BASE_URL !== '/api/v1' &&
      !/^https:\/\/[a-z0-9.-]+(:\d+)?\/api\/v1$/i.test(env.VITE_API_BASE_URL))
      throw new Error('Use an HTTPS API ending in /api/v1 or same-origin /api/v1')
    if (mode === 'live') {
      const fields = ['COMPANY', 'ADDRESS', 'EMAIL', 'GRIEVANCE_OFFICER', 'DISPUTE_CITY',
        'EFFECTIVE_DATE', 'DELETION_PERIOD', 'LIABILITY_CAP', 'PROVIDERS']
      const missing = fields.filter(field => {
        const value = env['VITE_LEGAL_' + field]?.trim()
        return !value || value.startsWith('[')
      })
      if (missing.length) throw new Error('Missing VITE_LEGAL_ fields — ' + missing.join(', '))
      if (env.VITE_SMS_OTP !== 'true') throw new Error('Enable SMS verification for launch')
    }
  }
  return { plugins: [react(), tailwindcss(), babel({ presets: [reactCompilerPreset()] })] }
})
