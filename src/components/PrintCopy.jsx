import { createPortal } from 'react-dom'

// Print only the selected document, outside the drawer and scrollable dialogs.
export default function PrintCopy({ children }) {
  return createPortal(<div className="print-copy hidden">{children}</div>, document.body)
}
