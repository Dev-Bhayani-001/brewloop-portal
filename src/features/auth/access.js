import { apiClient } from '../../services/apiClient'

export const localMail = import.meta.env.DEV && import.meta.env.VITE_LOCAL_MAIL === 'true'
export const access = {
  team: () => apiClient('/access/team'),
  invite: body => apiClient('/access/invite', { method: 'POST', body }),
  revoke: id => apiClient('/access/invite/' + id, { method: 'DELETE' }),
  update: (id, body) => apiClient('/access/team/' + id, { method: 'PATCH', body }),
  verify: () => apiClient('/access/verify', { method: 'POST' }),
  recover: email => apiClient('/access/recover', { method: 'POST', body: { email }, anonymous: true }),
  confirm: body => apiClient('/access/confirm', { method: 'POST', body, anonymous: true }),
  inbox: () => apiClient('/access/inbox', { anonymous: true, headers: { 'x-brewloop-preview': '1' } }),
}
