import { Download, FileBarChart, Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import DataTable from '../../components/common/DataTable.jsx'
import Card from '../../components/common/Card.jsx'
import { useStore } from '../../hooks/useStore.js'
import { usePortal } from '../../hooks/usePortal.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useToast } from '../../context/NotificationContext.jsx'
import { REPORTS, buildReport } from '../../services/reportService.js'
import { downloadCsv } from '../../lib/utils.js'
import { printTable } from '../../lib/print.js'
import { logActivity } from '../../services/activityService.js'

export default function ReportsPage({ scope }) {
  const db = useStore()
  const toast = useToast()
  const { profile } = usePortal()
  const { can } = usePermissions()
  const list = REPORTS.filter((r) => (scope === 'admin' || !r.admin) && can(r.module))
  const [id, setId] = useState(list[0]?.id)
  const rep = list.find((r) => r.id === id)
  const data = useMemo(() => (id ? buildReport(id, scope === 'faculty' ? { facultyId: profile.id } : {}) : { columns: [], rows: [] }), [id, scope, profile, db]) // eslint-disable-line react-hooks/exhaustive-deps
  const cols = data.columns.map((c) => ({ key: c.key, label: c.label, render: c.value ? (r) => c.value(r) : undefined, sort: c.value ? (r) => c.value(r) : undefined }))
  const exportCsv = () => { downloadCsv(`${id}-report-${new Date().toISOString().slice(0, 10)}`, data.rows, data.columns); logActivity('Reports', 'Exported', rep.name) }
  return (
    <>
      <PageHeader title="Reports" subtitle={scope === 'faculty' ? 'Reports limited to your students, courses and subjects.' : 'Download institution reports as CSV or print them.'} />
      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <nav aria-label="Reports" className="card h-fit p-2">
          {list.map((r) => <button key={r.id} onClick={() => setId(r.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium transition ${id === r.id ? 'bg-pine text-white' : 'text-slate-600 hover:bg-slate-100'}`}><FileBarChart size={17} />{r.name}</button>)}
        </nav>
        <Card title={rep?.name} subtitle={`${data.rows.length} rows`} action={<>{can(rep?.module, 'export') && <button className="btn-primary" onClick={exportCsv}><Download size={16} /> CSV</button>}<button className="btn-ghost" onClick={() => printTable(rep.name, data.columns, data.rows, scope === 'faculty' ? profile.name : db.settings.institution) || toast.error('Allow pop-ups to print')}><Printer size={16} /> Print</button></>}>
          <DataTable rows={data.rows.map((r, i) => ({ ...r, __k: r.id ?? i }))} rowKey="__k" columns={cols} pageSize={20} dense search={(r) => Object.values(r).filter((x) => typeof x === 'string').join(' ')} searchPlaceholder="Filter rows" />
        </Card>
      </div>
    </>
  )
}
