/** Role → capability map. Mirrors what the API must enforce server-side. */
export const ROLES = {
  platform_admin: 'platform_admin',
  manager: 'manager',
  staff: 'staff',
  customer: 'customer',
}

export const ROLE_LABELS = {
  platform_admin: 'Platform admin',
  manager: 'Manager',
  staff: 'Staff',
  customer: 'Customer',
}

const CAPABILITIES = {
  manager: ['customers', 'billing', 'cards', 'rewards', 'inventory', 'menu', 'offers', 'analytics', 'settings'],
  staff: ['customers', 'billing', 'cards', 'rewards'],
  platform_admin: ['admin'],
  customer: ['customer_portal'],
}

export const can = (role, capability) => CAPABILITIES[role]?.includes(capability) ?? false

export const MEMBER_STATUS_TONE = { active: 'success', invited: 'warning', locked: 'danger', deactivated: 'neutral' }

/** Landing route after login for each role. */
export const homeFor = (role) => {
  if (role === 'platform_admin') return '/admin'
  if (role === 'customer') return '/portal/loyalty'
  return '/'
}


// Only return to local routes captured by RequireAuth. The route guards still check permissions.
export function signInDestination(session, from) {
  if (session.mustResetPassword) return '/set-password'
  const { pathname, search = '', hash = '' } = from ?? {}
  if (typeof pathname !== 'string' || !/^\/(?!\/)/.test(pathname) || /[\\\s?#]/.test(pathname) ||
      (search && !String(search).startsWith('?')) || (hash && !String(hash).startsWith('#'))) {
    return homeFor(session.role)
  }
  return { pathname, search, hash }
}
