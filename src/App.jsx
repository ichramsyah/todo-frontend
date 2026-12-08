import { useEffect, useMemo, useRef, useState } from 'react'

const api = (path, opts) =>
  fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'done', label: 'Done' },
]

function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export default function App() {
  const [todos, setTodos] = useState([])
  const [title, setTitle] = useState('')
  const [filter, setFilter] = useState('all')
  const [online, setOnline] = useState(true)
  const input = useRef(null)

  const load = async () => {
    try {
      const res = await api('/todos')
      setTodos(await res.json())
      setOnline(true)
    } catch {
      setOnline(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement !== input.current) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const add = async (e) => {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    await api('/todos', { method: 'POST', body: JSON.stringify({ title: t }) })
    setTitle('')
    load()
  }

  const toggle = async (id) => {
    await api(`/todos/${id}`, { method: 'PATCH' })
    load()
  }

  const remove = async (id) => {
    await api(`/todos/${id}`, { method: 'DELETE' })
    load()
  }

  const open = todos.filter((t) => !t.done).length
  const done = todos.length - open

  const visible = useMemo(
    () =>
      todos.filter((t) =>
        filter === 'all' ? true : filter === 'open' ? !t.done : t.done,
      ),
    [todos, filter],
  )

  return (
    <div className="shell">
      <header className="top">
        <div>
          <h1>Tasks</h1>
          <p className="meta">
            <span className="num">{open}</span> open
            <i aria-hidden="true">/</i>
            <span className="num">{done}</span> done
          </p>
        </div>
        <span className={`status ${online ? 'up' : 'down'}`}>
          <b aria-hidden="true" />
          {online ? 'api online' : 'api unreachable'}
        </span>
      </header>

      <form className="add" onSubmit={add}>
        <input
          ref={input}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task"
          aria-label="New task"
          maxLength={200}
        />
        <kbd title="Press / to focus">/</kbd>
        <button type="submit" disabled={!title.trim()}>
          Add
        </button>
      </form>

      <nav className="tabs" aria-label="Filter">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            className={filter === f.key ? 'on' : ''}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </nav>

      <ul className="list">
        {visible.map((t) => (
          <li key={t.id} className={t.done ? 'done' : ''}>
            <label>
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => toggle(t.id)}
              />
              <span className="box" aria-hidden="true" />
              <span className="text">{t.title}</span>
            </label>
            <time className="when" dateTime={t.created_at}>
              {ago(t.created_at)}
            </time>
            <button
              className="del"
              onClick={() => remove(t.id)}
              aria-label={`Delete ${t.title}`}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>

      {visible.length === 0 && online && (
        <p className="empty">
          {todos.length === 0 ? 'Nothing here yet.' : 'No tasks in this view.'}
        </p>
      )}
    </div>
  )
}
