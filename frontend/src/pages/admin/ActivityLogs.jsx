import { Download } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Select from '../../components/common/Select.jsx'
import { useStore } from '../../hooks/useStore.js'
import { downloadCsv, fmtDateTime } from '../../lib/utils.js'

export default function ActivityLogs() {
  const db = useStore()
  const [mod, setMod] = useState('')
  const rows = db.activity.filter((a) => !mod || a.module === mod)
  return (
    <>
      <PageHeader title="Activity logs" subtitle="Who did what, and when. Kept in this browser for the demo — production needs server-side audit logging." actions={<button className="btn-ghost" onClick={() => downloadCsv('activity-log', rows, [{ label: 'Time', key: 'at' }, { label: 'User', key: 'userName' }, { label: 'Role', key: 'role' }, { label: 'Module', key: 'module' }, { label: 'Action', key: 'action' }, { label: 'Detail', key: 'detail' }])}><Download size={16} /> Export</button>} />
      <div className="card p-4 sm:p-5"><DataTable rows={rows} pageSize={25} search={(a) => `${a.userName} ${a.action} ${a.detail}`} searchPlaceholder="Search logs" toolbar={<Select className="w-44" value={mod} onChange={setMod} placeholder="All modules" options={[...new Set(db.activity.map((a) => a.module))].sort()} />} columns={[
        { key: 'at', label: 'Time', primary: true, render: (a) => fmtDateTime(a.at) }, { key: 'userName', label: 'User' }, { key: 'role', label: 'Role', render: (a) => a.role || '—' }, { key: 'module', label: 'Module' }, { key: 'action', label: 'Action', render: (a) => <span className="font-semibold text-pine">{a.action}</span> }, { key: 'detail', label: 'Detail', wrap: true, className: 'max-w-md' },
      ]} /></div>
    </>
  )
}
