const rules = {
  failed_logins: ['Failed sign-ins', 'Check with the account holder before starting recovery.'],
  unknown_logins: ['Unknown account attempts', 'Check sign-in traffic and rate limits for the platform.'],
  voids: ['Frequent bill voids', 'Compare the void reasons with the receipts and shift totals.'],
  redemptions: ['Rapid reward redemptions', 'Check the receipts and stamp history for each redemption.'],
  denials: ['Repeated access denials', 'Check the operator’s role and permissions for this shift.'],
  exports: ['Repeated activity exports', 'Confirm who requested the files and where they are stored.'],
  otp_failures: ['Failed OTP checks', 'Check verification traffic and SMS delivery across cafés.'],
}

export function describeAlert(rule) {
  const [title, guidance] = rules[rule] ?? ['Activity to review', 'Check the events before resolving this alert.']
  return { title, guidance }
}
