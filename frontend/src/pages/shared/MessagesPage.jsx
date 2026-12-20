import { ArrowLeft, MessageSquarePlus, Send } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import Avatar from '../../components/common/Avatar.jsx'
import Modal from '../../components/common/Modal.jsx'
import SearchBar from '../../components/common/SearchBar.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useStore } from '../../hooks/useStore.js'
import { messageService } from '../../services/messageService.js'
import { facultyScope, maps } from '../../lib/selectors.js'
import { fmtDateTime } from '../../lib/utils.js'

// Who each role may start a conversation with
function contactsFor(db, session, profile) {
  const M = maps(db)
  const staff = db.users.filter((u) => ['Super Admin', 'Admin', 'Principal'].includes(u.role))
  if (session.role === 'Student') {
    const teacherIds = new Set(db.timetable.filter((t) => t.batchId === profile.batchId && t.status !== 'Archived').map((t) => t.facultyId))
    if (profile.mentorId) teacherIds.add(profile.mentorId)
    const hods = db.departments.filter((d) => d.hodId && teacherIds.has(d.hodId) === false && [...teacherIds].some((f) => M.faculty[f]?.departmentId === d.id)).map((d) => d.hodId)
    return [...[...teacherIds, ...hods].map((f) => db.users.find((u) => u.refId === f)), ...staff].filter(Boolean).map((u) => ({ ...u, tag: u.refId === profile.mentorId ? 'Mentor' : u.role === 'HOD' || db.departments.some((d) => d.hodId === u.refId) ? 'HOD' : u.refType === 'faculty' ? 'Faculty' : 'Administration' }))
  }
  if (['Faculty', 'HOD'].includes(session.role)) {
    const sc = facultyScope(db, profile.id)
    return [...db.users.filter((u) => u.refType === 'faculty' && u.id !== session.userId).map((u) => ({ ...u, tag: 'Faculty' })), ...staff.map((u) => ({ ...u, tag: 'Administration' })), ...sc.students.map((s) => ({ ...db.users.find((u) => u.refId === s.id), tag: `Student · ${M.batches[s.batchId]?.code}` }))].filter((u) => u.id)
  }
  return db.users.filter((u) => u.id !== session.userId).map((u) => ({ ...u, tag: u.role }))
}

export default function MessagesPage() {
  const db = useStore()
  const { session, profile } = useAuth()
  const M = maps(db)
  const convs = useMemo(() => db.conversations.filter((c) => c.participants.includes(session.userId)).sort((a, b) => ((a.messages.at(-1)?.at ?? '') < (b.messages.at(-1)?.at ?? '') ? 1 : -1)), [db.conversations, session.userId])
  const [activeId, setActiveId] = useState(null)
  const [mobileThread, setMobileThread] = useState(false)
  const [text, setText] = useState('')
  const [picker, setPicker] = useState(false)
  const [q, setQ] = useState('')
  const end = useRef(null)
  const active = convs.find((c) => c.id === activeId) ?? (mobileThread ? null : convs[0])
  const other = (c) => M.users[c.participants.find((p) => p !== session.userId)]
  const unread = (c) => c.messages.length > 0 && c.messages.at(-1).from !== session.userId && c.lastRead?.[session.userId] !== c.messages.at(-1).at

  useEffect(() => { if (active) messageService.markRead(active.id, session.userId) }, [active?.id, active?.messages.length, session.userId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [active?.id, active?.messages.length])

  const open = (c) => { setActiveId(c.id); setMobileThread(true) }
  const send = async (e) => { e.preventDefault(); if (!text.trim() || !active) return; await messageService.send(active.id, session.userId, text); setText('') }
  const start = (u) => { const c = messageService.startConversation(session.userId, u.id); setPicker(false); setQ(''); setActiveId(c.id); setMobileThread(true) }
  const contacts = picker ? contactsFor(db, session, profile).filter((u) => (u.name + u.tag + u.email).toLowerCase().includes(q.toLowerCase())).slice(0, 60) : []

  return (
    <div className="card grid h-[calc(100dvh-11rem)] min-h-[min(480px,70dvh)] overflow-hidden md:h-[calc(100dvh-8.5rem)] md:grid-cols-[320px_minmax(0,1fr)]">
      <aside className={`flex min-h-0 flex-col border-r border-slate-100 ${mobileThread ? 'hidden md:flex' : 'flex'}`}>
        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-lg font-bold text-pine">Messages</p>
          <button className="btn-primary btn-sm" onClick={() => setPicker(true)}><MessageSquarePlus size={15} /> New</button>
        </div>
        {!convs.length ? <EmptyState className="m-4" title="No conversations" text="Start a conversation with your faculty, students or the office." /> : (
          <ul className="min-h-0 flex-1 overflow-auto">
            {convs.map((c) => { const o = other(c); const last = c.messages.at(-1); return (
              <li key={c.id}>
                <button onClick={() => open(c)} className={`flex w-full items-center gap-3 px-5 py-3 text-left transition ${active?.id === c.id ? 'bg-pine-50' : 'hover:bg-slate-50'}`}>
                  <Avatar name={o?.name} size="sm" />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-pine">{o?.name ?? 'Unknown'}</span><span className="block truncate text-sm text-slate-500">{last ? `${last.from === session.userId ? 'You: ' : ''}${last.text}` : 'No messages yet'}</span></span>
                  {unread(c) && <span className="h-2.5 w-2.5 rounded-full bg-brand-500" aria-label="Unread" />}
                </button>
              </li>
            ) })}
          </ul>
        )}
      </aside>
      <section className={`min-h-0 flex-col ${mobileThread || !convs.length ? 'flex' : 'hidden md:flex'}`}>
        {!active ? <EmptyState className="m-6" title="Select a conversation" /> : (
          <>
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
              <button className="grid h-9 w-9 place-items-center rounded-xl hover:bg-slate-100 md:hidden" onClick={() => setMobileThread(false)} aria-label="Back to conversations"><ArrowLeft size={18} /></button>
              <Avatar name={other(active)?.name} size="sm" />
              <div className="min-w-0"><p className="truncate font-bold text-pine">{other(active)?.name}</p><p className="text-xs text-slate-500">{other(active)?.role}</p></div>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-auto bg-slate-50/60 p-4 sm:p-5">
              {!active.messages.length && <p className="text-center text-sm text-slate-500">Say hello 👋</p>}
              {active.messages.map((m) => { const me = m.from === session.userId; return (
                <div key={m.id} className={`flex ${me ? 'justify-end' : ''}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-[15px] ${me ? 'rounded-br-md bg-pine text-white' : 'rounded-bl-md bg-white ring-1 ring-slate-200'}`}>
                    <p className="whitespace-pre-wrap break-words">{m.text}</p><p className={`mt-1 text-[11px] ${me ? 'text-emerald-100/80' : 'text-slate-400'}`}>{fmtDateTime(m.at)}</p>
                  </div>
                </div>
              ) })}
              <div ref={end} />
            </div>
            <form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-3">
              <label className="sr-only" htmlFor="msg">Message</label>
              <input id="msg" className="input" placeholder="Write a message…" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
              <button className="btn-primary" aria-label="Send message" disabled={!text.trim()}><Send size={16} /></button>
            </form>
          </>
        )}
      </section>
      <Modal open={picker} onClose={() => setPicker(false)} title="New conversation" size="sm">
        <SearchBar value={q} onChange={setQ} placeholder="Search people" />
        <ul className="mt-3 max-h-[50vh] divide-y divide-slate-100 overflow-auto">
          {contacts.map((u) => (
            <li key={u.id}><button onClick={() => start(u)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-slate-50"><Avatar name={u.name} size="xs" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold text-pine">{u.name}</span><span className="block truncate text-xs text-slate-500">{u.tag}</span></span></button></li>
          ))}
          {!contacts.length && <li className="py-6 text-center text-sm text-slate-500">No people found.</li>}
        </ul>
      </Modal>
    </div>
  )
}
