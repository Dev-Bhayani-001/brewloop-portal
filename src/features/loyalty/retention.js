export function audiences(days) {
  return [
    { label: 'One stamp away', match: row => Boolean(row.offer) },
    { label: 'Reward waiting', match: row => row.rewards > 0 },
    { label: 'First visit only', match: row => row.visits === 1 },
    { label: 'Away ' + days + '+ days', match: row => row.daysAway != null && row.daysAway >= days },
    { label: 'No visits yet', match: row => row.visits === 0 },
    { label: 'Regulars', match: row => row.visits >= 5 },
  ]
}

export function reminder(row, cafe, segment) {
  const reason = [
    'You’re one stamp away on “' + row.offer + '”. Ask us what qualifies next time you visit.',
    'You have a reward waiting. Show your loyalty card at the counter to use it.',
    'Thanks for your first visit! Bring your card next time to keep collecting stamps.',
    'It’s been a while. We’d love to see you again for your next cup.',
    'Welcome! Show your loyalty card on your first visit to start collecting stamps.',
    'Thanks for making us one of your regular stops. See you soon!',
  ][segment]
  return 'Hi ' + row.name.trim().split(/\s+/)[0] + ', it’s ' + cafe + '. ' + reason
}
