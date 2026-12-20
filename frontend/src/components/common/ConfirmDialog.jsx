import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import Modal from './Modal.jsx'

export default function ConfirmDialog({ open, onClose, onConfirm, title = 'Are you sure?', message, confirmLabel = 'Confirm', danger = false, requireReason = false }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => { setBusy(true); try { await onConfirm(reason) } finally { setBusy(false); setReason('') } }
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy || (requireReason && !reason.trim())} onClick={go}>{confirmLabel}</button></>}>
      <div className="flex gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${danger ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}><TriangleAlert size={20} /></span>
        <div className="min-w-0 flex-1 text-[15px] text-slate-600">{message}</div>
      </div>
      {requireReason && <label className="mt-4 block"><span className="label">Reason</span><textarea className="input min-h-20" value={reason} onChange={(e) => setReason(e.target.value)} /></label>}
    </Modal>
  )
}
