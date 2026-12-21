
import { useEffect, useState } from 'react'
import SmartMochi from './SmartMochi'
import './App.css'

const STORAGE = 'gradepilot-mochi-v1'
const id = () => crypto.randomUUID()

const legacyDemo = {
  id: 'demo',
  name: 'My first course',
  emoji: '📚',
  categories: [
    {
      id: 'demo-exams',
      name: 'Exams',
      weight: 40,
      scores: [85],
      drops: 0,
    },
    {
      id: 'demo-quizzes',
      name: 'Quizzes',
      weight: 30,
      scores: [92, 88],
      drops: 0,
    },
    {
      id: 'demo-final',
      name: 'Final Exam',
      weight: 30,
      scores: [],
      drops: 0,
    },
  ],
}

const colors = ['#c9bbff', '#ffcbd9', '#b7eee3', '#ffe4ad']
const icons = ['📚', '💻', '🧪', '📐', '🎨', '🌎', '📝']

function average(category, extra = null) {
  const scores = [...category.scores]
  if (extra !== null) scores.push(Number(extra))
  if (!scores.length || category.drops >= scores.length) return null
  const kept = scores.sort((a, b) => a - b).slice(category.drops)
  return kept.reduce((a, b) => a + b, 0) / kept.length
}

function calculate(course, simulation = null) {
  let weighted = 0
  let covered = 0

  for (const cat of course.categories) {
    const extra = simulation?.id === cat.id ? simulation.score : null
    const value = average(cat, extra)

    if (value !== null) {
      weighted += value * cat.weight
      covered += cat.weight
    }
  }

  return {
    grade: covered ? weighted / covered : null,
    covered,
  }
}

function format(value) {
  return value === null || !Number.isFinite(value)
    ? '—'
    : `${value.toFixed(1)}%`
}

function Mochi({ mood = 'happy', small = false }) {
  return (
    <div
      className={`mochi ${small ? 'mochi-small' : ''} ${mood}`}
      role="img"
      aria-label="Mochi the smiling yellow duck"
    >
      <div className="mochi-shadow" />
      <div className="mochi-body">
        <div className="mochi-hair" />
        <div className="mochi-wing left" />
        <div className="mochi-wing right" />
        <div className="mochi-eye eye-left" />
        <div className="mochi-eye eye-right" />
        <div className="mochi-blush blush-left" />
        <div className="mochi-blush blush-right" />
        <div className="mochi-beak" />
      </div>
      <div className="mochi-foot foot-left" />
      <div className="mochi-foot foot-right" />
      <div className="mochi-sparkle s1">✦</div>
      <div className="mochi-sparkle s2">✧</div>
    </div>
  )
}

function Ring({ value, size = 160 }) {
  const score = Math.max(0, Math.min(100, value ?? 0))

  return (
    <div
      className="grade-ring"
      style={{
        width: size,
        height: size,
        '--ring-value': `${score}%`,
      }}
      aria-label={`Current grade ${format(value)}`}
    >
      <div className="ring-inner">
        <strong>{format(value)}</strong>
        <span>YOUR GRADE</span>
      </div>
    </div>
  )
}

function EmptyState({ onCreate }) {
  return (
    <div
      className="surface-card"
      style={{
        textAlign: 'center',
        padding: '45px 24px',
        marginBottom: '24px',
        background: 'linear-gradient(135deg, #ffffff, #f3edff)',
      }}
    >
      <div style={{ fontSize: '48px' }}>🐥</div>

      <h2 style={{ margin: '16px 0 10px' }}>
        Your journey starts here!
      </h2>

      <p className="subtext">
        Welcome to GradePilot! Your little study universe
        is ready for you.
      </p>

      <p className="subtext">
        Add your first course and let Mochi help you
        reach your dream grades. 💜
      </p>

      <button
        className="primary-btn"
        style={{ marginTop: '20px' }}
        onClick={onCreate}
      >
        ＋ Create my first course
      </button>

      <p
        style={{
          marginTop: '20px',
          color: '#9274c9',
          fontSize: '13px',
        }}
      >
        ✨ Your grades. Your goals. Your glow-up.
      </p>
    </div>
  )
}

function App() {
  const [courses, setCourses] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE)

      if (!saved) return []

      const parsed = JSON.parse(saved)

      if (!Array.isArray(parsed)) return []

      return parsed.filter(c =>
        JSON.stringify(c) !== JSON.stringify(legacyDemo)
      )
    } catch {
      return []
    }
  })

  const [activeId, setActiveId] = useState(null)
  const [page, setPage] = useState('dashboard')
  const [sidebar, setSidebar] = useState(false)
  const [newCourse, setNewCourse] = useState('')
  const [newIcon, setNewIcon] = useState('📚')
  const [catName, setCatName] = useState('')
  const [catWeight, setCatWeight] = useState('')
  const [selectedCat, setSelectedCat] = useState('')
  const [score, setScore] = useState('')
  const [target, setTarget] = useState(90)
  const [guess, setGuess] = useState(95)
  const [message, setMessage] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(courses))
    } catch {
      setMessage(
        'Browser storage is unavailable. Download a backup to keep your grades.'
      )
    }
  }, [courses])

  const course = courses.find(c => c.id === activeId) ?? courses[0]

  const result = course
    ? calculate(course)
    : { grade: null, covered: 0 }

  const totalWeight = course
    ? course.categories.reduce((sum, c) => sum + c.weight, 0)
    : 0

  const remaining = Math.max(0, 100 - totalWeight)

  const currentCategory =
    course?.categories.find(c => c.id === selectedCat)
    ?? course?.categories[0]

  const prediction = course && currentCategory
    ? calculate(course, {
        id: currentCategory.id,
        score: guess,
      })
    : null

  const required =
    result.grade !== null && result.covered < 100
      ? (target * 100 - result.grade * result.covered)
        / (100 - result.covered)
      : null

  function focusNewCourse() {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setSidebar(true)
    }

    setTimeout(() => {
      const field = document.getElementById('newcourse')
      field?.scrollIntoView({ block: 'nearest' })
      field?.focus()
    }, 150)
  }

  function updateCourse(updater) {
    if (!course) return

    setCourses(old =>
      old.map(c => c.id === course.id ? updater(c) : c)
    )
  }

  function updateCategory(categoryId, updater) {
    updateCourse(c => ({
      ...c,
      categories: c.categories.map(cat =>
        cat.id === categoryId ? updater(cat) : cat
      ),
    }))
  }

  function addCourse(e) {
    e.preventDefault()

    const name = newCourse.trim()

    if (!name) return

    if (name.length > 70) {
      return alert('Use a shorter course name.')
    }

    if (courses.some(c =>
      c.name.toLowerCase() === name.toLowerCase()
    )) {
      return alert('That course already exists.')
    }

    const created = {
      id: id(),
      name,
      emoji: newIcon,
      categories: [],
    }

    setCourses(old => [...old, created])
    setActiveId(created.id)
    setNewCourse('')
    setSelectedCat('')
    setPage('grades')
    setSidebar(false)
    setMessage('New course created! Mochi is cheering for you. 🎉')
  }

  function addCategory(e) {
    e.preventDefault()

    if (!course) return

    const name = catName.trim()
    const weight = Number(catWeight)

    if (!name || !Number.isFinite(weight) || weight <= 0) {
      return alert('Enter a category name and a positive weight.')
    }

    if (weight > remaining + 0.00001) {
      return alert(`Only ${remaining.toFixed(1)}% weight remains.`)
    }

    if (course.categories.some(c =>
      c.name.toLowerCase() === name.toLowerCase()
    )) {
      return alert('That category name is already used.')
    }

    const created = {
      id: id(),
      name,
      weight,
      scores: [],
      drops: 0,
    }

    updateCourse(c => ({
      ...c,
      categories: [...c.categories, created],
    }))

    setSelectedCat(created.id)
    setCatName('')
    setCatWeight('')
  }

  function addScore(e) {
    e.preventDefault()

    if (!currentCategory || score === '') return

    const value = Number(score)

    if (!Number.isFinite(value) || value < 0 || value > 100) {
      return alert('Enter a score between 0 and 100.')
    }

    updateCategory(currentCategory.id, c => ({
      ...c,
      scores: [...c.scores, value],
    }))

    setScore('')
    setMessage('Score saved! One step at a time. 🌷')
  }

  function removeScore(categoryId, index) {
    updateCategory(categoryId, c => {
      const scores = c.scores.filter((_, i) => i !== index)

      return {
        ...c,
        scores,
        drops: Math.min(
          c.drops,
          Math.max(0, scores.length - 1)
        ),
      }
    })
  }

  function editScore(categoryId, index, original) {
    const answer = window.prompt(
      'Enter corrected score (0–100):',
      String(original)
    )

    if (answer === null) return
    if (!answer.trim()) return alert('Enter a score.')

    const number = Number(answer)

    if (!Number.isFinite(number) || number < 0 || number > 100) {
      return alert('Use a number from 0 to 100.')
    }

    updateCategory(categoryId, c => ({
      ...c,
      scores: c.scores.map((s, i) =>
        i === index ? number : s
      ),
    }))
  }

  function downloadBackup() {
    const data = JSON.stringify({
      version: 1,
      courses,
    }, null, 2)

    const url = URL.createObjectURL(
      new Blob([data], { type: 'application/json' })
    )

    const link = document.createElement('a')
    link.href = url
    link.download = 'gradepilot-mochi-backup.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function importBackup(e) {
    const file = e.target.files?.[0]

    if (!file) return

    try {
      if (file.size > 1000000) {
        throw Error('File is too large.')
      }

      const parsed = JSON.parse(await file.text())

      if (parsed.version !== 1 || !Array.isArray(parsed.courses)) {
        throw Error('Not a GradePilot backup.')
      }

      if (parsed.courses.length > 30) {
        throw Error('Too many courses.')
      }

      const names = new Set()

      const clean = parsed.courses.map(c => {
        if (
          typeof c.name !== 'string' ||
          !c.name.trim() ||
          c.name.length > 70
        ) {
          throw Error('Invalid course name.')
        }

        if (names.has(c.name.toLowerCase())) {
          throw Error('Duplicate course.')
        }

        names.add(c.name.toLowerCase())

        if (!Array.isArray(c.categories) || c.categories.length > 30) {
          throw Error('Invalid categories.')
        }

        const catNames = new Set()

        const categories = c.categories.map(cat => {
          if (
            typeof cat.name !== 'string' ||
            !cat.name.trim() ||
            cat.name.length > 70 ||
            catNames.has(cat.name.toLowerCase())
          ) {
            throw Error('Invalid category name.')
          }

          catNames.add(cat.name.toLowerCase())

          if (
            typeof cat.weight !== 'number' ||
            !Number.isFinite(cat.weight) ||
            cat.weight <= 0 ||
            cat.weight > 100
          ) {
            throw Error('Invalid weight.')
          }

          if (
            !Array.isArray(cat.scores) ||
            cat.scores.length > 300 ||
            cat.scores.some(s =>
              typeof s !== 'number' ||
              !Number.isFinite(s) ||
              s < 0 ||
              s > 100
            )
          ) {
            throw Error('Invalid scores.')
          }

          if (
            !Number.isInteger(cat.drops) ||
            cat.drops < 0 ||
            cat.drops >= Math.max(1, cat.scores.length)
          ) {
            throw Error('Invalid drop rule.')
          }

          return {
            id: id(),
            name: cat.name,
            weight: cat.weight,
            scores: cat.scores,
            drops: cat.drops,
          }
        })

        if (
          categories.reduce((s, cat) => s + cat.weight, 0)
          > 100.00001
        ) {
          throw Error('Course weights exceed 100%.')
        }

        return {
          id: id(),
          name: c.name,
          emoji: icons.includes(c.emoji) ? c.emoji : '📚',
          categories,
        }
      })

      if (!window.confirm(
        'Replace all current courses with this backup?'
      )) return

      setCourses(clean)
      setActiveId(null)
      setSelectedCat('')
      setMessage('Backup restored successfully! 💜')
    } catch (error) {
      alert(`Could not restore: ${error.message}`)
    } finally {
      e.target.value = ''
    }
  }

  const navigation = [
    ['dashboard', '⌂', 'Dashboard'],
    ['grades', '▤', 'My grades'],
    ['planner', '✧', 'What-if lab'],
    ['mochi', '🐥', 'Ask Mochi ✨'],
    ['vault', '↓', 'My vault'],
  ]

  return (
    <div className="app-shell">
      <button
        className="mobile-menu"
        onClick={() => setSidebar(true)}
        aria-label="Open navigation"
      >
        ☰
      </button>

      {sidebar && (
        <button
          className="mobile-shade"
          onClick={() => setSidebar(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={`sidebar ${sidebar ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <span className="brand-icon">✿</span>
          <span>
            gradepilot<span className="brand-dot">.</span>
          </span>
        </div>

        <p className="brand-caption">
          YOUR LITTLE STUDY UNIVERSE
        </p>

        <div className="nav-label">WORKSPACE</div>

        <nav aria-label="Main navigation">
          {navigation.map(([key, symbol, label]) => (
            <button
              key={key}
              className={`nav-link ${page === key ? 'active' : ''}`}
              onClick={() => {
                setPage(key)
                setSidebar(false)
                setMessage('')
              }}
            >
              <span className="nav-symbol">{symbol}</span>
              {label}

              {page === key && <span className="nav-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-divider" />
        <div className="nav-label">YOUR SUBJECTS</div>

        <div className="sidebar-courses">
          {!courses.length && (
            <p
              style={{
                fontSize: '12px',
                opacity: 0.65,
                padding: '10px',
              }}
            >
              Your courses will appear here ♡
            </p>
          )}

          {courses.map(c => (
            <button
              key={c.id}
              className={`subject-link ${course?.id === c.id ? 'selected' : ''}`}
              onClick={() => {
                setActiveId(c.id)
                setPage('dashboard')
                setSidebar(false)
              }}
            >
              <span>{c.emoji}</span>
              <span>{c.name}</span>
            </button>
          ))}
        </div>

        <form className="new-course-form" onSubmit={addCourse}>
          <label htmlFor="newcourse">＋ New course</label>

          <input
            id="newcourse"
            placeholder="e.g. CMSC 202"
            value={newCourse}
            onChange={e => setNewCourse(e.target.value)}
            required
            maxLength={70}
          />

          <div className="icon-choices">
            {icons.map(icon => (
              <button
                type="button"
                key={icon}
                className={newIcon === icon ? 'chosen' : ''}
                onClick={() => setNewIcon(icon)}
                aria-label={`Choose ${icon} icon`}
              >
                {icon}
              </button>
            ))}
          </div>

          <button className="sidebar-create" type="submit">
            Create course ✨
          </button>
        </form>

        <div className="sidebar-bottom">
          <Mochi small />
          <div>
            <strong>Mochi says...</strong>
            <span>You've got this! ♡</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            MY SPACE <span>✦</span> {page.toUpperCase()}
          </div>

          <span className="top-status">
            ● YOUR STUDY SPACE
          </span>
        </header>

        {message && (
          <div className="notice" role="status">
            <span>{message}</span>
            <button
              onClick={() => setMessage('')}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        {page === 'dashboard' && (
          <>
            <section className="welcome-banner">
              <div className="banner-sparkle one">✦</div>
              <div className="banner-sparkle two">✳</div>

              <div className="banner-copy">
                <span className="eyebrow">
                  A LITTLE PROGRESS EVERY DAY ✨
                </span>

                <h1>
                  Your grades,<br />
                  <em>your glow-up.</em>
                </h1>

                <p>
                  Plan smarter, stress less, and let Mochi
                  cheer you on.
                </p>

                <button
                  className="primary-btn"
                  onClick={() => {
                    if (course) {
                      setPage('grades')
                    } else {
                      focusNewCourse()
                    }
                  }}
                >
                  {course
                    ? "Let's get studying"
                    : "Let's get started"}
                  {' '}<span>↗</span>
                </button>
              </div>

              <div className="banner-mochi">
                <div className="bubble bubble-one" />
                <div className="bubble bubble-two" />
                <Mochi />
                <div className="mochi-speech">
                  {course ? 'you got this! ♡' : 'hi bestie! ♡'}
                </div>
              </div>
            </section>

            <div className="section-heading">
              <div>
                <span className="eyebrow dark">
                  YOUR LITTLE OVERVIEW
                </span>
                <h2>My study space <span>🌷</span></h2>
              </div>

              <span className="soft-pill">
                {courses.length} {courses.length === 1 ? 'course' : 'courses'}
              </span>
            </div>

            {!course && (
              <EmptyState onCreate={focusNewCourse} />
            )}

            {course && (
              <div className="dashboard-grid">
                <div className="surface-card main-grade-card">
                  <div className="card-title-row">
                    <span className="eyebrow dark">
                      CURRENT COURSE
                    </span>
                    <span className="course-emoji">
                      {course.emoji}
                    </span>
                  </div>

                  <h3>{course.name}</h3>

                  <div className="ring-layout">
                    <Ring value={result.grade} />

                    <div className="ring-explainer">
                      <strong>
                        {result.grade === null
                          ? 'Ready when you are!'
                          : result.grade >= 90
                            ? 'Looking good, superstar!'
                            : 'Every step counts!'}
                      </strong>

                      <p>
                        {result.covered}% of your course
                        weight has scores so far.
                      </p>

                      <button
                        className="text-btn"
                        onClick={() => setPage('grades')}
                      >
                        Manage grades →
                      </button>
                    </div>
                  </div>
                </div>

                <div className="surface-card goal-card">
                  <span className="eyebrow dark">
                    YOUR NEXT QUEST 🎯
                  </span>

                  <h3>Dream grade</h3>
                  <div className="goal-number">{target}%</div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={target}
                    onChange={e => setTarget(Number(e.target.value))}
                    aria-label="Dream grade"
                  />

                  <p>
                    Set your goal and explore what it takes
                    to get there.
                  </p>

                  <button
                    className="text-btn"
                    onClick={() => setPage('planner')}
                  >
                    Open grade planner →
                  </button>
                </div>
              </div>
            )}

            {courses.length > 0 && (
              <>
                <div className="section-heading second">
                  <div>
                    <span className="eyebrow dark">
                      ALL YOUR SUBJECTS
                    </span>
                    <h2>Course collection <span>✿</span></h2>
                  </div>
                </div>

                <div className="course-grid">
                  {courses.map((c, index) => {
                    const r = calculate(c)

                    return (
                      <button
                        className="mini-course-card"
                        key={c.id}
                        style={{
                          '--course-color': colors[index % colors.length],
                        }}
                        onClick={() => {
                          setActiveId(c.id)
                          setPage('grades')
                        }}
                      >
                        <span className="mini-emoji">{c.emoji}</span>
                        <strong>{c.name}</strong>

                        <span className="mini-grade">
                          {format(r.grade)}
                        </span>

                        <span className="mini-progress">
                          <i style={{ width: `${r.grade ?? 0}%` }} />
                        </span>

                        <small>
                          {r.covered}% weight graded · Open →
                        </small>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </>
        )}

        {(page === 'grades' || page === 'planner') && !course && (
          <section className="page-panel">
            <div className="page-heading">
              <span className="eyebrow dark">
                YOUR STUDY JOURNEY ✨
              </span>

              <h1>
                {page === 'grades'
                  ? 'My grades'
                  : 'What-if wonderland'}
              </h1>

              <p>Create a course to unlock this space.</p>
            </div>

            <EmptyState onCreate={focusNewCourse} />
          </section>
        )}

        {page === 'grades' && course && (
          <section className="page-panel">
            <div className="page-heading">
              <span className="eyebrow dark">
                THE GRADE GARDEN 🌼
              </span>

              <h1>{course.emoji} {course.name}</h1>

              <p>
                Grow your grades one assignment at a time.
              </p>
            </div>

            <div className="metric-grid">
              <div className="little-metric">
                <span>Graded average</span>
                <strong>{format(result.grade)}</strong>
              </div>

              <div className="little-metric">
                <span>Weight graded</span>
                <strong>{result.covered}%</strong>
              </div>

              <div className="little-metric">
                <span>Weight unassigned</span>
                <strong>{remaining.toFixed(1)}%</strong>
              </div>
            </div>

            <div className="two-column">
              <div className="surface-card">
                <h3>✿ Grade categories</h3>

                <p className="subtext">
                  Use the weights from your syllabus.
                  They should total 100%.
                </p>

                {course.categories.map(cat => (
                  <div className="category-item" key={cat.id}>
                    <div className="category-header">
                      <div>
                        <strong>{cat.name}</strong>
                        <small>{cat.weight}% of course</small>
                      </div>

                      <strong className="purple-text">
                        {format(average(cat))}
                      </strong>
                    </div>

                    <div className="mini-progress">
                      <i style={{
                        width: `${average(cat) ?? 0}%`,
                      }} />
                    </div>

                    <div className="category-actions">
                      <label>
                        Drop lowest

                        <select
                          value={cat.drops}
                          onChange={e => updateCategory(
                            cat.id,
                            c => ({
                              ...c,
                              drops: Number(e.target.value),
                            })
                          )}
                        >
                          {Array.from(
                            { length: Math.max(1, cat.scores.length) },
                            (_, i) => (
                              <option value={i} key={i}>
                                {i}
                              </option>
                            )
                          )}
                        </select>
                      </label>

                      <button
                        onClick={() => {
                          if (!window.confirm(
                            `Delete ${cat.name} and all its scores?`
                          )) return

                          updateCourse(c => ({
                            ...c,
                            categories: c.categories.filter(
                              x => x.id !== cat.id
                            ),
                          }))
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}

                <form className="stack-form" onSubmit={addCategory}>
                  <h4>＋ Add category</h4>

                  <input
                    placeholder="Exams, Quizzes, Projects..."
                    value={catName}
                    onChange={e => setCatName(e.target.value)}
                    required
                    maxLength={70}
                  />

                  <input
                    type="number"
                    placeholder={`Weight % (remaining ${remaining.toFixed(1)}%)`}
                    value={catWeight}
                    onChange={e => setCatWeight(e.target.value)}
                    min="0.01"
                    max={remaining}
                    step="any"
                    required
                  />

                  <button
                    className="primary-btn"
                    disabled={remaining < 0.01}
                  >
                    Add category +
                  </button>
                </form>
              </div>

              <div className="surface-card">
                <h3>✎ Score studio</h3>

                {course.categories.length ? (
                  <>
                    <label className="input-label">
                      Select category
                    </label>

                    <select
                      value={currentCategory?.id ?? ''}
                      onChange={e => setSelectedCat(e.target.value)}
                    >
                      {course.categories.map(cat => (
                        <option value={cat.id} key={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>

                    <form className="stack-form" onSubmit={addScore}>
                      <label className="input-label">
                        Assessment score (%)
                      </label>

                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        placeholder="e.g. 92"
                        value={score}
                        onChange={e => setScore(e.target.value)}
                        required
                      />

                      <button className="primary-btn">
                        Save score ♡
                      </button>
                    </form>

                    <div className="score-list">
                      {currentCategory?.scores.map((s, index) => (
                        <div className="score-item" key={index}>
                          <span>Assessment {index + 1}</span>
                          <strong>{format(s)}</strong>

                          <button onClick={() =>
                            editScore(currentCategory.id, index, s)
                          }>
                            Edit
                          </button>

                          <button onClick={() =>
                            removeScore(currentCategory.id, index)
                          }>
                            ×
                          </button>
                        </div>
                      ))}

                      {!currentCategory?.scores.length && (
                        <p className="subtext">
                          No scores yet. Let's add one!
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="subtext">
                    Create a category first, then add your grades here.
                  </p>
                )}

                <div className="mochi-hint">
                  🐥 Mochi tip: Scores in a category currently
                  count equally.
                </div>
              </div>
            </div>
          </section>
        )}

        {page === 'planner' && course && (
          <section className="page-panel">
            <div className="page-heading">
              <span className="eyebrow dark">
                A LITTLE MAGIC ✨
              </span>

              <h1>What-if wonderland</h1>

              <p>
                Try possibilities without changing a single saved grade.
              </p>
            </div>

            <div className="two-column">
              <div className="surface-card">
                <h3>🔮 Future grade simulator</h3>

                {course.categories.length ? (
                  <>
                    <label className="input-label">
                      Choose a category
                    </label>

                    <select
                      value={currentCategory?.id ?? ''}
                      onChange={e => setSelectedCat(e.target.value)}
                    >
                      {course.categories.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <div className="slider-heading">
                      <span>Imagine getting...</span>
                      <strong>{guess}%</strong>
                    </div>

                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={guess}
                      onChange={e => setGuess(Number(e.target.value))}
                    />

                    <div className="prediction-box">
                      <span>Predicted graded average</span>
                      <strong>{format(prediction?.grade)}</strong>
                      <small>
                        Based on {prediction?.covered ?? 0}%
                        of the course weight
                      </small>
                    </div>

                    <p className="subtext">
                      One extra score is simulated in the selected
                      category. Nothing is saved.
                    </p>
                  </>
                ) : (
                  <p>Add a grading category first.</p>
                )}
              </div>

              <div className="surface-card">
                <h3>🎯 Target grade quest</h3>

                <div className="slider-heading">
                  <span>My goal</span>
                  <strong>{target}%</strong>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  value={target}
                  onChange={e => setTarget(Number(e.target.value))}
                />

                {Math.abs(totalWeight - 100) > 0.001 ? (
                  <div className="friendly-info">
                    Complete your grading weights to 100% first.
                  </div>
                ) : result.grade === null ? (
                  <div className="friendly-info">
                    Enter at least one score to unlock this quest.
                  </div>
                ) : result.covered >= 100 ? (
                  <div className="friendly-info">
                    All categories have scores. Use the simulator
                    to explore future assessments.
                  </div>
                ) : (
                  <div className="prediction-box mint">
                    <span>Average needed in ungraded categories</span>
                    <strong>{format(required)}</strong>

                    <small>
                      {required > 100
                        ? 'Above 100% — not achievable without extra credit.'
                        : required <= 0
                          ? 'Already secured under these assumptions! 🎉'
                          : 'You can do it, one step at a time! ♡'}
                    </small>
                  </div>
                )}

                <p className="subtext">
                  Assumes currently graded category averages stay
                  unchanged and the remaining weight is entirely
                  ungraded.
                </p>
              </div>
            </div>

            <div className="mochi-encouragement">
              <Mochi small />
              <p>
                “You're more than a number. Keep going at your own pace!”
                {' '}<strong>— Mochi 🐥</strong>
              </p>
            </div>
          </section>
        )}

        {page === 'vault' && (
          <section className="page-panel">
            <div className="page-heading">
              <span className="eyebrow dark">
                KEEP YOUR PROGRESS SAFE 💜
              </span>

              <h1>Your grade vault</h1>

              <p>
                Your courses are saved in this browser.
                You can also download a backup.
              </p>
            </div>

            <div className="two-column">
              <div className="surface-card vault-card">
                <span className="vault-emoji">💌</span>
                <h3>Take your grades with you</h3>

                <p>
                  Download a JSON backup of your courses,
                  categories, and scores.
                </p>

                <button
                  className="primary-btn"
                  onClick={downloadBackup}
                >
                  ↓ Download my grades
                </button>
              </div>

              <div className="surface-card vault-card">
                <span className="vault-emoji">📦</span>
                <h3>Bring your grades back</h3>

                <p>
                  Restore from a previous GradePilot backup.
                  This replaces your current browser data.
                </p>

                <label className="upload-label">
                  ↑ Choose a backup file

                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={importBackup}
                  />
                </label>
              </div>
            </div>

            <p className="privacy-note">
              🔒 No account required. This version stores grades
              in your browser's local storage. Clearing browser
              data or using another device can erase access
              unless you keep a backup.
            </p>
          </section>
        )}

        {page === 'mochi' && (
          course ? (
            <SmartMochi course={course} />
          ) : (
            <section className="page-panel">
              <div className="page-heading">
                <span className="eyebrow dark">
                  YOUR LITTLE STUDY BESTIE ✨
                </span>
                <h1>Ask Mochi 🐥</h1>
                <p>Your personal grade assistant.</p>
              </div>

              <div
                className="surface-card"
                style={{
                  textAlign: 'center',
                  padding: '40px 24px',
                }}
              >
                <div style={{ fontSize: '48px' }}>🐥</div>

                <h2 style={{ margin: '16px 0' }}>
                  Hi bestie!
                </h2>

                <p className="subtext">
                  I'm Mochi, your little study companion!
                  Let's add your first course so I can help
                  you plan your grades.
                </p>

                <button
                  className="primary-btn"
                  style={{ marginTop: '20px' }}
                  onClick={focusNewCourse}
                >
                  ＋ Add my first course
                </button>
              </div>
            </section>
          )
        )}

        <footer>
          Made with ♡ for students everywhere · GradePilot × Mochi 🐥
          <br />
          <small>
            For planning only. Always check your syllabus
            and official grades.
          </small>
        </footer>
      </main>
    </div>
  )
}

export default App
