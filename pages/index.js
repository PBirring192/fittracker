
import { useEffect, useMemo, useState } from 'react'
import { supabase as sbFromEnv } from '../lib/supabaseClient'
import dynamic from 'next/dynamic'

const Recharts = dynamic(() => import('recharts'), { ssr: false })

function todayKey() {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function readCfg() {
  const lsUrl = typeof window !== 'undefined' ? localStorage.getItem('SUPABASE_URL') : null
  const lsKey = typeof window !== 'undefined' ? localStorage.getItem('SUPABASE_ANON_KEY') : null
  return { url: lsUrl || '', key: lsKey || '' }
}

function Tab({ label, active, onClick }) { return <button onClick={onClick} className={`btn ${active ? 'primary' : ''}`}>{label}</button> }

function Auth({ onAuth, supabase }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('signin')
  const [error, setError] = useState('')
  const handleAuth = async () => {
    if (!supabase) return
    setError('')
    if (mode === 'signin') {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
      else onAuth(data.user)
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else onAuth(data.user)
    }
  }
  return (
    <div className="card" style={{ maxWidth: 420, margin: '48px auto' }}>
      <h2 className="text-lg font-semibold mb-2">{mode === 'signin' ? 'Sign In' : 'Sign Up'}</h2>
      <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="w-full mb-2" />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full mb-2" />
      {error && <div style={{ color: '#dc2626', fontSize: 14, marginBottom: 8 }}>{error}</div>}
      <button onClick={handleAuth} className="btn primary w-full">{mode === 'signin' ? 'Sign In' : 'Sign Up'}</button>
      <div className="mt-2" style={{ textAlign: 'center', fontSize: 14 }}>
        {mode === 'signin' ? (
          <span onClick={() => setMode('signup')} style={{ color: '#2563eb', cursor: 'pointer' }}>Need an account? Sign Up</span>
        ) : (
          <span onClick={() => setMode('signin')} style={{ color: '#2563eb', cursor: 'pointer' }}>Have an account? Sign In</span>
        )}
      </div>
    </div>
  )
}

function Config({ onSave }) {
  const start = readCfg()
  const [url, setUrl] = useState(start.url)
  const [key, setKey] = useState(start.key)
  function save() {
    if (typeof window !== 'undefined') {
      localStorage.setItem('SUPABASE_URL', url || '')
      localStorage.setItem('SUPABASE_ANON_KEY', key || '')
    }
    onSave({ url, key })
  }
  return (
    <div className="card" style={{ maxWidth: 520, margin: '24px auto' }}>
      <h1 className="text-xl font-semibold mb-2">Configure Supabase</h1>
      <label className="text-sm">URL<input className="w-full" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://YOUR-PROJECT.supabase.co" /></label>
      <label className="text-sm" style={{ display: 'block', marginTop: 8 }}>Anon key<input className="w-full" value={key} onChange={e => setKey(e.target.value)} placeholder="paste anon key" /></label>
      <button onClick={save} className="btn primary" style={{ marginTop: 12 }}>Save</button>
      <p style={{ fontSize: 12, color: '#475569', marginTop: 8 }}>You can also set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY at build time in Vercel.</p>
    </div>
  )
}

function MacroBar({ label, value, target }) {
  const percent = target ? Math.min(100, Math.round((value / target) * 100)) : 0
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span>{label}</span><span>{value}/{target}</span></div>
      <div style={{ height: 8, background: '#e5e7eb', borderRadius: 8 }}>
        <div style={{ height: 8, background: '#0f172a', borderRadius: 8, width: `${percent}%` }} />
      </div>
    </div>
  )
}

function buildWeeklyData(entries, weights) {
  const data = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    const key = date.toISOString().slice(0, 10)
    const cal = entries.filter(e => e.date === key).reduce((s, e) => s + (e.calories || 0), 0)
    const wt = (weights.find(w => w.date === key) || {}).weight ?? null
    data.push({ date: key, calories: cal, weight: wt })
  }
  return data
}

function Diagnostics() {
  const [results] = useState(() => {
    const out = []
    const k = todayKey()
    const rx = /^\\d{4}-\\d{2}-\\d{2}$/
    out.push({ name: 'todayKey format', pass: rx.test(k) })
    const percent = (() => { const v = 50, t = 100; return t ? Math.min(100, Math.round((v / t) * 100)) : 0 })()
    out.push({ name: 'MacroBar percent 50/100', pass: percent === 50 })
    const wd = buildWeeklyData([{ date: k, calories: 500 }], [{ date: k, weight: 80 }])
    out.push({ name: 'Weekly data length', pass: wd.length === 7 })
    const todayRow = wd.find(r => r.date === k)
    out.push({ name: 'Weekly calories aggregate', pass: todayRow?.calories === 500 })
    out.push({ name: 'Weekly weight present', pass: todayRow?.weight === 80 })
    return out
  })
  return (
    <div className="card" style={{ maxWidth: 560, margin: '0 auto' }}>
      <h2 className="text-lg font-semibold mb-3">Diagnostics</h2>
      <table className="w-full text-sm">
        <thead><tr className="text-left"><th className="py-2">Test</th><th className="py-2">Pass</th></tr></thead>
        <tbody>
          {results.map((r, i) => (<tr key={i}><td className="py-2">{r.name}</td><td className="py-2">{String(r.pass)}</td></tr>))}
        </tbody>
      </table>
    </div>
  )
}

export default function Home() {
  const [supabase, setSupabase] = useState(sbFromEnv)
  const [tab, setTab] = useState('log')
  const [user, setUser] = useState(null)
  const [dateKey, setDateKey] = useState(todayKey())
  const [entries, setEntries] = useState([])
  const [weights, setWeights] = useState([])
  const [meal, setMeal] = useState('breakfast')
  const [food, setFood] = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fat, setFat] = useState('')
  const [fiber, setFiber] = useState('')
  const [weightInput, setWeightInput] = useState('')
  const [targets, setTargets] = useState({ calories: 2000, protein: 150, carbs: 250, fat: 70, fiber: 30 })

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (supabase) {
      supabase.auth.getUser().then(({ data }) => setUser(data.user || null))
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user || null)
      })
      return () => { subscription.unsubscribe() }
    }
  }, [supabase])

  useEffect(() => { if (user && supabase) fetchAll() }, [user, supabase])

  async function fetchAll() {
    const { data: e } = await supabase.from('entries').select('*').eq('user_id', user.id)
    setEntries(e || [])
    const { data: w } = await supabase.from('weights').select('*').eq('user_id', user.id)
    setWeights(w || [])
    const { data: s } = await supabase.from('settings').select('*').eq('user_id', user.id).maybeSingle()
    if (s) setTargets({ calories: s.calories_target, protein: s.protein_target, carbs: s.carbs_target, fat: s.fat_target, fiber: s.fiber_target })
  }

  function onConfigSaved({ url, key }) {
    import('@supabase/supabase-js').then(({ createClient }) => {
      const client = url && key ? createClient(url, key) : null
      setSupabase(client)
    })
  }

  async function addEntry() {
    if (!supabase || !user) return
    if (!food.trim()) return
    const payload = { user_id: user.id, date: dateKey, meal, food: food.trim(), calories: Number(calories)||0, protein: Number(protein)||0, carbs: Number(carbs)||0, fat: Number(fat)||0, fiber: Number(fiber)||0 }
    await supabase.from('entries').insert(payload)
    setFood('')
    setCalories('')
    setProtein('')
    setCarbs('')
    setFat('')
    setFiber('')
    fetchAll()
  }

  async function deleteEntry(id) {
    if (!supabase || !user) return
    await supabase.from('entries').delete().eq('id', id).eq('user_id', user.id)
    fetchAll()
  }

  async function saveWeight() {
    if (!supabase || !user) return
    const v = Number(weightInput)
    if (!v) return
    await supabase.from('weights').upsert({ user_id: user.id, date: dateKey, weight: v }, { onConflict: 'user_id,date' })
    setWeightInput('')
    fetchAll()
  }

  async function signOut() { if (supabase) await supabase.auth.signOut() }

  const entriesForDay = useMemo(() => entries.filter(e => e.date === dateKey), [entries, dateKey])
  const totals = useMemo(() => entriesForDay.reduce((acc, e) => {
    acc.calories += e.calories || 0
    acc.protein += e.protein || 0
    acc.carbs += e.carbs || 0
    acc.fat += e.fat || 0
    acc.fiber += e.fiber || 0
    return acc
  }, { calories:0, protein:0, carbs:0, fat:0, fiber:0 }), [entriesForDay])

  const { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } = Recharts || {}

  if (!supabase) {
    return (
      <div style={{ maxWidth: 960, margin: '0 auto', padding: 16 }}>
        <Config onSave={onConfigSaved} />
        <Diagnostics />
      </div>
    )
  }

  if (!user) return <Auth onAuth={setUser} supabase={supabase} />

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 16 }}>
      <header style={{ display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Nutrition Tracker</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="date" value={dateKey} onChange={e => setDateKey(e.target.value)} />
          <button className="btn" onClick={() => setDateKey(todayKey())}>Today</button>
          <button className="btn" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <nav style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
        <Tab label="Log" active={tab === 'log'} onClick={() => setTab('log')} />
        <Tab label="Weigh In" active={tab === 'weight'} onClick={() => setTab('weight')} />
        <Tab label="Summary" active={tab === 'summary'} onClick={() => setTab('summary')} />
        <Tab label="Settings" active={tab === 'settings'} onClick={() => setTab('settings')} />
        <Tab label="Diag" active={tab === 'diag'} onClick={() => setTab('diag')} />
      </nav>

      <main style={{ marginTop: 16 }}>
        {tab === 'log' && (
          <div className="card">
            <h2 className="text-lg font-semibold mb-3">Log food for {dateKey}</h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: 12,
              alignItems: 'start',
              width: '100%',
              maxWidth: '100%',
              overflowX: 'auto',
              paddingBottom: 8,
            }}>
              <label className="text-sm">Meal<select className="w-full" value={meal} onChange={e => setMeal(e.target.value)}><option value="breakfast">Breakfast</option><option value="lunch">Lunch</option><option value="dinner">Dinner</option><option value="snack">Snack</option><option value="drink">Drink</option><option value="other">Other</option></select></label>
              <label className="text-sm">Food<input className="w-full" value={food} onChange={e => setFood(e.target.value)} placeholder="Chicken breast" /></label>
              <label className="text-sm">Cal<input type="number" className="w-full" value={calories} onChange={e => setCalories(e.target.value)} /></label>
              <label className="text-sm">Protein g<input type="number" className="w-full" value={protein} onChange={e => setProtein(e.target.value)} /></label>
              <label className="text-sm">Carbs g<input type="number" className="w-full" value={carbs} onChange={e => setCarbs(e.target.value)} /></label>
              <label className="text-sm">Fat g<input type="number" className="w-full" value={fat} onChange={e => setFat(e.target.value)} /></label>
              <label className="text-sm">Fiber g<input type="number" className="w-full" value={fiber} onChange={e => setFiber(e.target.value)} /></label>
            </div>
            <button onClick={addEntry} className="btn primary" style={{ marginTop: 12 }}>Add</button>

            <div style={{ marginTop: 16, overflowX: 'auto' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="py-2">Meal</th>
                    <th className="py-2">Food</th>
                    <th className="py-2">Cal</th>
                    <th className="py-2">P</th>
                    <th className="py-2">C</th>
                    <th className="py-2">F</th>
                    <th className="py-2">Fib</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {entriesForDay.length === 0 && <tr><td colSpan={8} className="py-4" style={{ color: '#64748b', textAlign: 'center' }}>No entries</td></tr>}
                  {entriesForDay.map(e => (
                    <tr key={e.id}>
                      <td className="py-2">{e.meal}</td>
                      <td className="py-2">{e.food}</td>
                      <td className="py-2">{e.calories}</td>
                      <td className="py-2">{e.protein}</td>
                      <td className="py-2">{e.carbs}</td>
                      <td className="py-2">{e.fat}</td>
                      <td className="py-2">{e.fiber}</td>
                      <td className="py-2" style={{ textAlign: 'right' }}><button onClick={() => deleteEntry(e.id)} className="btn">Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16, marginTop: 16 }}>
              <div>
                <div className="text-sm">Calories logged: <b>{totals.calories}</b></div>
                <div className="text-sm">Protein: <b>{totals.protein} g</b></div>
                <div className="text-sm">Carbs: <b>{totals.carbs} g</b></div>
                <div className="text-sm">Fat: <b>{totals.fat} g</b></div>
                <div className="text-sm">Fiber: <b>{totals.fiber} g</b></div>
              </div>
              <div>
                <MacroBar label="Calories" value={totals.calories} target={targets.calories} />
                <MacroBar label="Protein" value={totals.protein} target={targets.protein} />
                <MacroBar label="Carbs" value={totals.carbs} target={targets.carbs} />
                <MacroBar label="Fat" value={totals.fat} target={targets.fat} />
                <MacroBar label="Fiber" value={totals.fiber} target={targets.fiber} />
              </div>
            </div>
          </div>
        )}

        {tab === 'weight' && (
          <div className="card">
            <h2 className="text-lg font-semibold mb-3">Weigh in for {dateKey}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
              <label className="text-sm">Weight<input type="number" className="w-full" value={weightInput} onChange={e => setWeightInput(e.target.value)} /></label>
              <div style={{ display: 'flex', alignItems: 'end' }}><button onClick={saveWeight} className="btn primary w-full">Save</button></div>
            </div>
          </div>
        )}

        {tab === 'summary' && (
          <div className="card">
            <h2 className="text-lg font-semibold mb-3">Last 7 days</h2>
            {Recharts && Recharts.LineChart && Recharts.ResponsiveContainer && Recharts.CartesianGrid && Recharts.XAxis && Recharts.YAxis && Recharts.Tooltip && Recharts.Line ? (
              <Recharts.ResponsiveContainer width="100%" height={300}>
                <Recharts.LineChart data={buildWeeklyData(entries, weights)}>
                  <Recharts.CartesianGrid strokeDasharray="3 3" />
                  <Recharts.XAxis dataKey="date" />
                  <Recharts.YAxis yAxisId="left" />
                  <Recharts.YAxis yAxisId="right" orientation="right" />
                  <Recharts.Tooltip />
                  <Recharts.Line type="monotone" dataKey="calories" stroke="#8884d8" yAxisId="left" />
                  <Recharts.Line type="monotone" dataKey="weight" stroke="#82ca9d" yAxisId="right" />
                </Recharts.LineChart>
              </Recharts.ResponsiveContainer>
            ) : (
              <div style={{ color: '#dc2626', fontSize: 14 }}>Chart components not loaded.</div>
            )}
          </div>
        )}

        {tab === 'settings' && (
          <SettingsWrapper targets={targets} setTargets={setTargets} supabase={supabase} user={user} />
        )}

        {tab === 'diag' && (
          <Diagnostics />
        )}
      </main>
    </div>
  )
}

function SettingsWrapper({ targets, setTargets, supabase, user }) {
  const [saving, setSaving] = useState(false)
  const [local, setLocal] = useState(targets)
  useEffect(() => setLocal(targets), [targets])
  async function save() {
    if (!supabase || !user) return
    setSaving(true)
    await supabase.from('settings').upsert({
      user_id: user.id,
      calories_target: local.calories,
      protein_target: local.protein,
      carbs_target: local.carbs,
      fat_target: local.fat,
      fiber_target: local.fiber
    })
    setTargets(local)
    setSaving(false)
  }
  return (
    <div className="card" style={{ maxWidth: 560, margin: '0 auto' }}>
      <h2 className="text-lg font-semibold mb-3">Targets</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
        <label className="text-sm">Calories<input type="number" className="w-full" value={local.calories} onChange={e => setLocal({ ...local, calories: Number(e.target.value) })} /></label>
        <label className="text-sm">Protein<input type="number" className="w-full" value={local.protein} onChange={e => setLocal({ ...local, protein: Number(e.target.value) })} /></label>
        <label className="text-sm">Carbs<input type="number" className="w-full" value={local.carbs} onChange={e => setLocal({ ...local, carbs: Number(e.target.value) })} /></label>
        <label className="text-sm">Fat<input type="number" className="w-full" value={local.fat} onChange={e => setLocal({ ...local, fat: Number(e.target.value) })} /></label>
        <label className="text-sm">Fiber<input type="number" className="w-full" value={local.fiber} onChange={e => setLocal({ ...local, fiber: Number(e.target.value) })} /></label>
      </div>
      <button onClick={save} disabled={saving} className="btn primary" style={{ marginTop: 12 }}>{saving ? 'Saving' : 'Save'}</button>
    </div>
  )
}
