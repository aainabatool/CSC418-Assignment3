import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { Plus, Search, Trash2, Pencil, Check, ListTodo, CircleCheck, Clock } from 'lucide-react'

const API = '/api'

type Task = {
  id: number
  title: string
  description: string
  completed: boolean
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [error, setError] = useState('')

  async function loadTasks() {
    try {
      const res = await axios.get(`${API}/tasks`)
      setTasks(res.data)
      setError('')
    } catch {
      setError('Cannot connect to backend. Ensure FastAPI is running on port 8000.')
    }
  }

  useEffect(() => { loadTasks() }, [])

  async function addTask(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    try {
      await axios.post(`${API}/tasks`, {
        title: title.trim(),
        description: description.trim(),
        completed: false
      })
      setTitle('')
      setDescription('')
      await loadTasks()
    } catch {
      setError('Could not create task. Check your backend API.')
    }
  }

  async function toggleTask(task: Task) {
    await axios.put(`${API}/tasks/${task.id}`, { completed: !task.completed })
    await loadTasks()
  }

  async function deleteTask(id: number) {
    if (!confirm('Delete this task permanently?')) return
    await axios.delete(`${API}/tasks/${id}`)
    await loadTasks()
  }

  function startEdit(task: Task) {
    setEditing(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description || '')
  }

  async function saveEdit(id: number) {
    await axios.put(`${API}/tasks/${id}`, {
      title: editTitle,
      description: editDescription,
      completed: tasks.find(t => t.id === id)?.completed ?? false
    })
    setEditing(null)
    await loadTasks()
  }

  const filtered = useMemo(() => tasks.filter(t => {
    const matches = `${t.title} ${t.description}`.toLowerCase().includes(search.toLowerCase())
    const status = filter === 'all' || (filter === 'completed' ? t.completed : !t.completed)
    return matches && status
  }), [tasks, search, filter])

  const completed = tasks.filter(t => t.completed).length
  const pending = tasks.length - completed

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center gap-3">
          <div className="bg-indigo-600 text-white p-2 rounded-xl"><ListTodo size={24}/></div>
          <div>
            <h1 className="text-xl font-bold">TaskFlow</h1>
            <p className="text-sm text-slate-500">Your work, organized.</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8">
          <p className="text-indigo-600 font-semibold text-sm mb-2">TASK MANAGEMENT</p>
          <h2 className="text-3xl font-bold tracking-tight">Good work starts here.</h2>
          <p className="text-slate-500 mt-2">Capture tasks, track progress, and stay focused.</p>
        </div>

        {error && <div role="alert" className="mb-5 bg-red-50 text-red-700 p-4 rounded-xl">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Stat icon={<ListTodo/>} label="Total tasks" value={tasks.length} color="indigo"/>
          <Stat icon={<Clock/>} label="Pending" value={pending} color="amber"/>
          <Stat icon={<CircleCheck/>} label="Completed" value={completed} color="emerald"/>
        </div>

        <section className="bg-white rounded-2xl border border-slate-200 p-6 mb-8 shadow-sm">
          <h3 className="font-bold text-lg mb-4">Create a task</h3>
          <form onSubmit={addTask} className="space-y-3">
            <input data-testid="task-title" aria-label="Task title" required value={title}
              onChange={e => setTitle(e.target.value)} placeholder="What needs to get done?"
              className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-200"/>
            <textarea data-testid="task-description" aria-label="Task description" value={description}
              onChange={e => setDescription(e.target.value)} placeholder="Add a description (optional)"
              className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-200 resize-none" rows={2}/>
            <button data-testid="add-task" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-3 flex items-center gap-2 font-semibold">
              <Plus size={18}/> Add task
            </button>
          </form>
        </section>

        <section>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <h3 className="text-xl font-bold">Your tasks <span className="text-slate-400">({filtered.length})</span></h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-3 text-slate-400"/>
                <input data-testid="task-search" aria-label="Search tasks" value={search} onChange={e=>setSearch(e.target.value)}
                  placeholder="Search tasks..." className="pl-10 pr-4 py-2.5 border border-slate-200 bg-white rounded-xl w-full"/>
              </div>
              <select data-testid="task-filter" aria-label="Filter tasks" value={filter} onChange={e=>setFilter(e.target.value)}
                className="border border-slate-200 bg-white rounded-xl px-4 py-2.5">
                <option value="all">All tasks</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {filtered.map(task => (
              <article data-testid="task-item" key={task.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex gap-4 items-start shadow-sm">
                <button data-testid="toggle-task" aria-label={task.completed ? 'Mark pending' : 'Mark complete'}
                  onClick={()=>toggleTask(task)} className={`mt-1 rounded-full border-2 p-1 ${task.completed?'bg-emerald-500 border-emerald-500 text-white':'border-slate-300 text-transparent hover:border-indigo-500'}`}>
                  <Check size={16}/>
                </button>
                <div className="flex-1 min-w-0">
                  {editing === task.id ? (
                    <div className="space-y-2">
                      <input aria-label="Edit title" value={editTitle} onChange={e=>setEditTitle(e.target.value)} className="w-full border rounded-lg p-2"/>
                      <textarea aria-label="Edit description" value={editDescription} onChange={e=>setEditDescription(e.target.value)} className="w-full border rounded-lg p-2"/>
                      <div className="flex gap-2">
                        <button data-testid="save-edit" onClick={()=>saveEdit(task.id)} className="bg-indigo-600 text-white px-3 py-2 rounded-lg">Save</button>
                        <button onClick={()=>setEditing(null)} className="border px-3 py-2 rounded-lg">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h4 data-testid="task-name" className={`font-semibold break-words ${task.completed?'line-through text-slate-400':''}`}>{task.title}</h4>
                      {task.description && <p className="text-sm text-slate-500 mt-1 break-words">{task.description}</p>}
                      <span className={`inline-block mt-3 text-xs font-semibold px-2.5 py-1 rounded-full ${task.completed?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-700'}`}>{task.completed?'Completed':'Pending'}</span>
                    </>
                  )}
                </div>
                {editing !== task.id && <div className="flex gap-1">
                  <button data-testid="edit-task" aria-label="Edit task" onClick={()=>startEdit(task)} className="p-2 text-slate-400 hover:text-indigo-600"><Pencil size={18}/></button>
                  <button data-testid="delete-task" aria-label="Delete task" onClick={()=>deleteTask(task.id)} className="p-2 text-slate-400 hover:text-red-600"><Trash2 size={18}/></button>
                </div>}
              </article>
            ))}
            {filtered.length===0 && <div data-testid="empty-state" className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-300">
              <ListTodo className="mx-auto text-slate-300 mb-3" size={36}/>
              <p className="font-semibold">No tasks found</p>
              <p className="text-slate-500 text-sm mt-1">Add a task or change your search/filter.</p>
            </div>}
          </div>
        </section>
      </main>
      <footer className="text-center text-slate-400 text-sm py-8">TaskFlow · Simple task management</footer>
    </div>
  )
}

function Stat({icon,label,value,color}:{icon:React.ReactNode,label:string,value:number,color:string}) {
  const styles:any = {indigo:'bg-indigo-50 text-indigo-600',amber:'bg-amber-50 text-amber-600',emerald:'bg-emerald-50 text-emerald-600'}
  return <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
    <div className={`p-3 rounded-xl ${styles[color]}`}>{icon}</div>
    <div><p className="text-sm text-slate-500">{label}</p><p data-testid={`stat-${label.toLowerCase().replace(' ','-')}`} className="text-2xl font-bold">{value}</p></div>
  </div>
}
