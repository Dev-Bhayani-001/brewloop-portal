export const resources = {
  inventory: 'Stock', recipes: 'Recipe',
  bills: 'Bill', bill_items: 'Bill line', sms_logs: 'SMS record', rewards: 'Reward', offer_progress: 'Stamp balance',
  customers: 'Customer', loyalty_cards: 'Card', offers: 'Offer', items: 'Menu item',
  categories: 'Category', users: 'Account', account_links: 'Account link',
  alerts: 'Security alert', access: 'Access', sessions: 'Session', exports: 'Export', views: 'Sensitive read',
  businesses: 'Café', subscription_requests: 'Gold request',
}

export const eventTitle = row => row.resource === 'access' && row.action === 'print requested' ? 'Requested card print'
  : row.resource === 'views' ? 'Viewed ' + row.details.category
  : row.resource === 'exports' ? 'Requested ' + row.details.category
  : row.action === 'reconciled' ? 'Register count saved'
  : row.action === 'invited'
  ? 'Staff invitation created' : (resources[row.resource] || 'Record') + ' ' + row.action

export const detailValue = value => Array.isArray(value)
  ? value.map(detailValue).join(' → ') : value == null ? 'Unset' : String(value)

export function activityCsv(items) {
  const columns = ['id','at','cafe','cafeId','actor','actorId','role','resource','action','subjectId',
    'customerId','billId','requestId','details','imported']
  function escape(value) {
    const text = typeof value === 'object' && value ? JSON.stringify(value) : String(value ?? '')
    const safe = /^[\s\p{Cc}]*[=+@-]/u.test(text) ? "'" + text : text
    return '"' + safe.replaceAll('"','""') + '"'
  }
  return [columns.join(','), ...items.map(row => columns.map(key => escape(row[key])).join(','))].join('\r\n')
}
