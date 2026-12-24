/**
 * Fill these in before publishing. Every legal page reads from here,
 * so each detail only needs to be changed once.
 */
export const LEGAL = {
  providers: import.meta.env.VITE_LEGAL_PROVIDERS || '[list providers before publishing]',
  company: import.meta.env.VITE_LEGAL_COMPANY || '[Legal entity name]',
  address: import.meta.env.VITE_LEGAL_ADDRESS || '[Registered office address]',
  email: import.meta.env.VITE_LEGAL_EMAIL || '[legal@your-domain]',
  grievanceOfficer: import.meta.env.VITE_LEGAL_GRIEVANCE_OFFICER || '[Grievance Officer name]',
  disputeCity: import.meta.env.VITE_LEGAL_DISPUTE_CITY || '[City, State]',
  effectiveDate: import.meta.env.VITE_LEGAL_EFFECTIVE_DATE || '[Effective date]',
  deletionPeriod: import.meta.env.VITE_LEGAL_DELETION_PERIOD || '[X days]',
  liabilityCap: import.meta.env.VITE_LEGAL_LIABILITY_CAP || '[₹ amount]',
}
