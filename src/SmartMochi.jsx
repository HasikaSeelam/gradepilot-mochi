
import { useEffect, useRef, useState } from 'react'
import './SmartMochi.css'

// Smart Mochi v1: free, local, rule-based grade assistant.
// Uses the current GradePilot course data.
// No API requests or paid services.

const suggestions = [
  'How am I doing?',
  'Can I get an A?',
  'What is my weakest category?',
  'What if I get 95 in quizzes?',
  'What should I focus on?',
  'Explain my grade',
]

function percent(number) {
  return Number.isFinite(number)
    ? `${number.toFixed(2)}%`
    : 'N/A'
}

function categoryAverage(category, extra = null) {
  const scores = Array.isArray(category.scores)
    ? [...category.scores]
    : []

  if (extra !== null) scores.push(extra)

  const drops = Number(category.drops ?? 0)

  if (!scores.length || drops < 0 || drops >= scores.length) {
    return null
  }

  const remaining = scores
    .sort((a, b) => a - b)
    .slice(drops)

  return remaining.reduce((sum, n) => sum + n, 0) /
    remaining.length
}

function calculate(course, simulation = null) {
  let weighted = 0
  let covered = 0

  for (const category of course?.categories ?? []) {
    const extra = simulation?.categoryId === category.id
      ? simulation.score
      : null

    const avg = categoryAverage(category, extra)

    if (avg !== null) {
      weighted += avg * category.weight
      covered += category.weight
    }
  }

  return {
    grade: covered > 0 ? weighted / covered : null,
    covered,
  }
}

function findCategory(question, categories) {
  const text = question.toLowerCase()

  // Prefer a direct match with a saved category name.
  const direct = [...categories]
    .sort((a, b) => b.name.length - a.name.length)
    .find(c => text.includes(c.name.toLowerCase()))

  if (direct) return direct

  const aliases = [
    [/quizz|quiz/, /quizz|quiz/],
    [/exam|test|midterm/, /exam|test|midterm/],
    [/final/, /final/],
    [/project/, /project/],
    [/homework|assignment/, /homework|assignment/],
    [/lab/, /lab/],
    [/participation|attendance/, /participation|attendance/],
  ]

  for (const [questionPattern, categoryPattern] of aliases) {
    if (questionPattern.test(text)) {
      const found = categories.find(c =>
        categoryPattern.test(c.name.toLowerCase())
      )

      if (found) return found
    }
  }

  return null
}

function extractTarget(text) {
  if (/\b(?:an a|an a grade|an a-|grade a|an a\+)\b/i.test(text)) {
    return 90
  }

  const patterns = [
    /(?:reach|target|goal|finish with|end with|aim for|need for)\s*(\d{1,3}(?:\.\d+)?)/i,
    /(?:get|earn|have|achieve)\s*(\d{1,3}(?:\.\d+)?)\s*%?\s*(?:overall|in the course|as my final grade)/i,
    /\b(\d{1,3}(?:\.\d+)?)\s*%\s*(?:overall|final grade|in the course)/i,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return Number(match[1])
  }

  return null
}

function getScenarioScore(text) {
  const patterns = [
    /what if.*?(?:get|score|got|make|earn|earned)\s*(\d{1,3}(?:\.\d+)?)/i,
    /(?:if i get|if i score|if i got|if i make|if i earn)\s*(\d{1,3}(?:\.\d+)?)/i,
    /(?:simulate|predict|try)\s*(\d{1,3}(?:\.\d+)?)/i,
    /what if\s*(\d{1,3}(?:\.\d+)?)/i,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return Number(match[1])
  }

  return null
}

function replyTo(question, course) {
  const text = question.trim().toLowerCase()

  if (!text) {
    return 'Type a question and I’ll help you explore your grades! 🌷'
  }

  if (/^(hi|hello|hey|hii|heyy|mochi)[!?.\s]*$/i.test(text)) {
    return 'Hiiii! 🐥💛 I’m Mochi, your little grade buddy! Ask me about your course, your goals, or a hypothetical score.'
  }

  if (/help|what can you do|how do i use/i.test(text)) {
    return 'I can summarize your grades, explain weighted averages, calculate target grades, find your lowest category average, and simulate a new score. Try: “What if I get 95 in quizzes?” ✨'
  }

  if (!course) {
    return 'Let’s start by creating your first course! 📚 Use the sidebar to add a course, then add grading categories and scores. I’ll be right here!'
  }

  const categories = course.categories ?? []
  const result = calculate(course)
  const configured = categories.reduce(
    (sum, cat) => sum + cat.weight, 0
  )

  if (!categories.length) {
    return `Let's set up ${course.name}! 🌼 Add your grading categories (Exams, Quizzes, Final, etc.) and their weights in My grades. Then I can calculate your progress.`
  }

  const graded = categories
    .map(cat => ({
      ...cat,
      avg: categoryAverage(cat),
    }))
    .filter(cat => cat.avg !== null)

  const breakdown = categories.map(cat => {
    const avg = categoryAverage(cat)
    return `• ${cat.name}: ${avg === null ? 'Not graded' : percent(avg)} (weight ${cat.weight}%, drops ${cat.drops})`
  }).join('\n')

  const scenario = getScenarioScore(text)

  if (scenario !== null) {
    if (!Number.isFinite(scenario) || scenario < 0 || scenario > 100) {
      return 'Try a hypothetical score between 0 and 100. 🌸'
    }

    const category = findCategory(text, categories)

    if (!category) {
      return `I can simulate ${percent(scenario)}! 💜 Tell me which category to use. Your categories are: ${categories.map(c => c.name).join(', ')}.\n\nFor example: "What if I get ${scenario} in ${categories[0].name}?"`
    }

    const predicted = calculate(course, {
      categoryId: category.id,
      score: scenario,
    })

    const difference = result.grade === null
      ? null
      : predicted.grade - result.grade

    return `🔮 Alternate universe unlocked!\n\nIf you score ${percent(scenario)} on one NEW assessment in ${category.name}:\n\nCurrent graded average: ${percent(result.grade)}\nPredicted graded average: ${percent(predicted.grade)}\nChange: ${difference === null ? 'First graded result' : `${difference >= 0 ? '+' : ''}${difference.toFixed(2)} percentage points`}\n\nThis projection covers ${predicted.covered}% of the course weight and assumes equally weighted assessments within the category, with its drop rule applied.\n\n✨ Nothing was saved.`
  }

  if (/weakest|lowest|struggling|hardest category|worst category/i.test(text)) {
    if (!graded.length) {
      return 'We need some scores first before I can identify a lowest category average. 🌱'
    }

    const lowest = [...graded].sort((a, b) => a.avg - b.avg)[0]

    return `🌷 Your lowest graded category average is ${lowest.name} at ${percent(lowest.avg)}.\n\nThat doesn't mean you're doing badly! Its course weight is ${lowest.weight}%, so consider that weight, upcoming assessments, and your syllabus before deciding where to focus.`
  }

  if (/focus|prioriti[sz]e|study next|next move|study plan/i.test(text)) {
    const ungraded = categories.filter(cat => !cat.scores.length)

    if (!graded.length) {
      return 'Start by entering one real score in My grades. After that, I can help you identify priorities. 📚'
    }

    const biggest = [...categories]
      .sort((a, b) => b.weight - a.weight)[0]

    const lowest = [...graded]
      .sort((a, b) => a.avg - b.avg)[0]

    return `📚 Let's make a simple plan!\n\n1. Check ${biggest.name}, because it has the largest category weight (${biggest.weight}%).\n2. Review ${lowest.name}, your lowest graded category average (${percent(lowest.avg)}).\n3. ${ungraded.length ? `Prepare for upcoming work in ${ungraded.map(c => c.name).join(', ')}.` : 'Review any upcoming assessments that could change your current averages.'}\n\nMochi tip: Your deadlines, assessment point values, and available study time matter too. 💛`
  }

  if (/explain|how.*calculat|breakdown|category averages|weighted average/i.test(text)) {
    return `🧮 Here's how I calculate ${course.name}!\n\n${breakdown}\n\nI multiply each graded category average by its weight, add those contributions, then divide by the total weight of categories that have grades.\n\nCurrent graded average: ${percent(result.grade)}\nWeight currently graded: ${result.covered}%\nTotal configured weight: ${configured}%\n\nA category with no scores is excluded from your current graded average.`
  }

  if (/target|goal|need|can i get|can i reach|finish with|end with|an a\b|pass the course/i.test(text)) {
    const target = extractTarget(text)

    if (target === null) {
      return 'Of course! 🎯 Tell me your target percentage, like “Can I reach 90% overall?”'
    }

    if (target < 0 || target > 100) {
      return 'Choose a target between 0 and 100%. 🌸'
    }

    if (Math.abs(configured - 100) > 0.001) {
      return `Before I calculate your target, your category weights must total 100%. They currently total ${configured.toFixed(2)}%.\n\nOpen My grades and finish entering the weights from your syllabus. 📚`
    }

    if (result.grade === null) {
      return 'Add at least one grade so I can calculate what you need for your goal. 🌱'
    }

    if (result.covered >= 99.999) {
      return `Your current graded average is ${percent(result.grade)}, and all categories have scores. I can't treat the course as unfinished without knowing which additional assessments remain. Use a what-if question to simulate another score.`
    }

    const required = (
      target * 100 - result.grade * result.covered
    ) / (100 - result.covered)

    const message = required > 100
      ? 'That is above 100%, so it is not achievable under these assumptions without extra credit or other grading adjustments.'
      : required <= 0
        ? 'That target is already secured under the current assumptions! 🎉'
        : `This is within the 0–100% range. Let's make a plan! 💜`

    return `🎯 Your target quest\n\nGoal: ${percent(target)}\nCurrent graded average: ${percent(result.grade)}\nWeight of categories without scores: ${(100 - result.covered).toFixed(2)}%\n\nYou'd need an average of ${percent(required)} across those ungraded categories.\n\n${message}\n\nImportant: This assumes the averages in categories that already have scores are final. Additional assignments in those categories can change the actual requirement.`
  }

  if (/drop|dropped|lowest score/i.test(text)) {
    return `🪄 Drop-lowest rules\n\n${breakdown}\n\nMochi removes the configured number of lowest scores before averaging each category. Open My grades to adjust drop rules.\n\nA category must retain at least one score.`
  }

  if (/how am i|current|overview|summary|grade|progress|doing|status/i.test(text)) {
    if (result.grade === null) {
      return `Let's get ${course.name} started! 🐥 Add your first assessment score in My grades, and I'll help you understand your progress.`
    }

    return `🌸 Here's your ${course.name} check-in!\n\nCurrent graded average: ${percent(result.grade)}\nGraded category weight: ${result.covered}%\n\n${breakdown}\n\n${result.covered < 100 ? 'This is your average across graded categories, not necessarily your final course grade.' : 'Every category currently has scores, but future assessments may still change your grade.'}\n\nYou're more than a percentage, okay? 💛`
  }

  return `I'm still learning my grade-related questions! 🐥💜\n\nTry asking:\n• How am I doing?\n• Can I reach 90% overall?\n• What if I get 95 in ${categories[0].name}?\n• What is my weakest category?\n• Explain my grade\n\nFor unrelated subjects, I'll need a real AI model in a future version.`
}


export default function SmartMochi({ course }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    })
  }, [messages])

  function sendMessage(e) {
    e.preventDefault()

    const question = input.trim()
    if (!question) return

    const answer = replyTo(question, course)

    setMessages(old => [
      ...old,
      { role: 'user', content: question },
      { role: 'mochi', content: answer },
    ])

    setInput('')
  }

  return (
    <div className="mochi-chat-page">
      <div className="mochi-chat-window">

        <header className="mochi-chat-top">
          <div className="mochi-chat-avatar">🐥</div>
          <div className="mochi-chat-identity">
            <strong>Mochi</strong>
            <span>Your little grade buddy ✨</span>
          </div>
          <span className="mochi-chat-status">●</span>
        </header>

        <div className="mochi-chat-body">
          {messages.length === 0 ? (
            <div className="mochi-chat-welcome">
              <div className="mochi-welcome-duck">🐥</div>
              <h1>Hiii, what can I help with? ♡</h1>
              <p>Ask me anything about your grades.</p>
            </div>
          ) : (
            <div className="mochi-conversation">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={
                    message.role === 'user'
                      ? 'mochi-message user'
                      : 'mochi-message assistant'
                  }
                >
                  {message.role === 'mochi' && (
                    <span className="mochi-message-icon">🐥</span>
                  )}

                  <div className="mochi-message-text">
                    {message.content}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="mochi-chat-input-area">
          <form
            className="mochi-chat-form"
            onSubmit={sendMessage}
          >
            <input
              type="text"
              placeholder="Message Mochi..."
              aria-label="Message Mochi"
              value={input}
              maxLength={500}
              onChange={e => setInput(e.target.value)}
            />

            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
            >
              ↑
            </button>
          </form>
          <small>
            Mochi uses your saved grades to calculate answers.
          </small>
        </div>

      </div>
    </div>
  )
}
