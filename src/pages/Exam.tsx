import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'

interface Question {
  id: string; question: string; option_a: string; option_b: string
  option_c: string; option_d: string; option_e: string
  correct_answers: string[]; explanation: string
}

const LETTERS = ['A','B','C','D','E']

export default function Exam({ session }: { session: Session }) {
  const [questions, setQuestions] = useState<Question[]>([])
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [answers, setAnswers] = useState<string[][]>([])
  const [started, setStarted] = useState(false)
  const [finished, setFinished] = useState(false)
  const [count, setCount] = useState(20)
  const [timeLeft, setTimeLeft] = useState(0)
  const [timerActive, setTimerActive] = useState(false)
  const [subjects, setSubjects] = useState<{id:string;name:string}[]>([])
  const [subjectFilter, setSubjectFilter] = useState<string[]>([])

  useEffect(() => {
    supabase.from('subjects').select('id, name').order('name').then(({ data }) => { if (data) setSubjects(data) })
  }, [])

  useEffect(() => {
    if (!timerActive) return
    if (timeLeft <= 0) { setFinished(true); return }
    const t = setTimeout(() => setTimeLeft(prev => prev - 1), 1000)
    return () => clearTimeout(t)
  }, [timeLeft, timerActive])

  const start = async () => {
    let query = supabase.from('questions').select('*')
    if (subjectFilter.length > 0) {
      const { data: chapters } = await supabase.from('chapters').select('id').in('subject_id', subjectFilter)
      const ids = (chapters||[]).map(c => c.id)
      query = query.in('chapter_id', ids)
    }
    const { data } = await query
    if (!data || data.length === 0) return
    const shuffled = [...data].sort(() => Math.random()-0.5).slice(0, count)
    setQuestions(shuffled)
    setAnswers(new Array(shuffled.length).fill([]))
    setTimeLeft(count*90)
    setTimerActive(true)
    setStarted(true)
  }

  const toggleAnswer = (letter: string) => {
    setSelected(prev => prev.includes(letter) ? prev.filter(l => l!==letter) : [...prev, letter])
  }

  const goTo = (index: number) => {
    const newAnswers = [...answers]
    newAnswers[current] = selected
    setAnswers(newAnswers)
    setSelected(newAnswers[index]||[])
    setCurrent(index)
  }

  const finish = async () => {
    const newAnswers = [...answers]
    newAnswers[current] = selected
    setAnswers(newAnswers)
    setTimerActive(false)
    setFinished(true)
    for (let i=0; i<questions.length; i++) {
      const q = questions[i]
      const sel = newAnswers[i]||[]
      const correct = JSON.stringify([...sel].sort()) === JSON.stringify([...q.correct_answers].sort())
      if (!correct) await supabase.from('error_notebook').upsert({ user_id: session.user.id, question_id: q.id, updated_at: new Date().toISOString() })
    }
  }

  const score = finished ? answers.filter((ans,i) => JSON.stringify([...ans].sort())===JSON.stringify([...questions[i].correct_answers].sort())).length : 0
  const formatTime = (s: number) => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`

  if (!started) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-gray-800 space-y-6">
        <div>
          <Link to="/" className="text-gray-500 hover:text-white text-sm">Retour</Link>
          <h2 className="text-white text-2xl font-bold mt-3">Mode Examen</h2>
          <p className="text-gray-400 mt-1">Questions melangees, correction a la fin</p>
        </div>
        <div>
          <label className="text-gray-300 font-semibold mb-2 block">Nombre de questions</label>
          <div className="flex gap-2">
            {[10,20,30,50].map(n => (
              <button key={n} onClick={() => setCount(n)}
                className={`flex-1 py-2 rounded-lg border transition-colors ${count===n ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400'}`}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-gray-300 font-semibold mb-2 block">Matieres</label>
          <div className="flex flex-wrap gap-2">
            {subjects.map(s => (
              <button key={s.id} onClick={() => setSubjectFilter(prev => prev.includes(s.id) ? prev.filter(id => id!==s.id) : [...prev, s.id])}
                className={`px-3 py-1 rounded-full border text-sm transition-colors ${subjectFilter.includes(s.id) ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400'}`}>
                {s.name}
              </button>
            ))}
          </div>
        </div>
        <button onClick={start} className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 rounded-lg transition-colors">
          Lancer l'examen
        </button>
      </div>
    </div>
  )

  if (finished) return (
    <div className="min-h-screen bg-gray-950 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-white text-3xl font-black">Resultats</h2>
          <div className="text-6xl font-black text-emerald-400 my-4">{score}/{questions.length}</div>
          <p className="text-gray-400">{Math.round((score/questions.length)*100)}% de reussite</p>
        </div>
        <div className="space-y-4">
          {questions.map((q,i) => {
            const ans = answers[i]||[]
            const correct = JSON.stringify([...ans].sort())===JSON.stringify([...q.correct_answers].sort())
            return (
              <div key={q.id} className={`rounded-xl p-5 border ${correct ? 'border-emerald-700 bg-emerald-900/20' : 'border-red-700 bg-red-900/20'}`}>
                <p className="text-white font-medium">{i+1}. {q.question}</p>
                <p className="text-gray-400 text-sm mt-2">Ta reponse: <span className="text-white">{ans.join(', ')||'Aucune'}</span> | Correct: <span className="text-emerald-400">{q.correct_answers.join(', ')}</span></p>
                {q.explanation && <p className="text-gray-300 text-sm mt-2 italic">{q.explanation}</p>}
              </div>
            )
          })}
        </div>
        <div className="flex gap-3 mt-8">
          <Link to="/" className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-semibold py-3 rounded-lg text-center">Accueil</Link>
          <Link to="/errors" className="flex-1 bg-red-900/50 hover:bg-red-900 text-red-400 font-semibold py-3 rounded-lg text-center">Mes erreurs</Link>
        </div>
      </div>
    </div>
  )

  const q = questions[current]
  return (
    <div className="min-h-screen bg-gray-950 px-4 py-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <span className="text-gray-400 text-sm">{current+1}/{questions.length}</span>
          <span className={`font-mono font-bold text-lg ${timeLeft<60 ? 'text-red-400' : 'text-emerald-400'}`}>
            {formatTime(timeLeft)}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 mb-6">
          {questions.map((_,i) => (
            <button key={i} onClick={() => goTo(i)}
              className={`w-8 h-8 rounded-full text-xs font-bold transition-colors ${i===current ? 'bg-emerald-500 text-white' : answers[i]?.length>0 ? 'bg-gray-600 text-white' : 'bg-gray-800 text-gray-400'}`}>
              {i+1}
            </button>
          ))}
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 mb-6">
          <p className="text-white text-lg font-semibold">{q.question}</p>
        </div>
        <div className="space-y-3 mb-6">
          {LETTERS.map(letter => {
            const optionText = q[`option_${letter.toLowerCase()}` as keyof Question] as string
            if (!optionText) return null
            const isSelected = selected.includes(letter)
            return (
              <button key={letter} onClick={() => toggleAnswer(letter)}
                className={`w-full text-left px-5 py-4 rounded-xl border transition-all ${isSelected ? 'border-emerald-500 bg-emerald-900/20 text-white' : 'border-gray-700 bg-gray-800 text-white hover:border-gray-500'}`}>
                <span className="font-bold mr-3">{letter}.</span>{optionText}
              </button>
            )
          })}
        </div>
        <div className="flex gap-3">
          {current>0 && <button onClick={() => goTo(current-1)} className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-semibold py-3 rounded-xl">Precedent</button>}
          {current<questions.length-1 ? (
            <button onClick={() => goTo(current+1)} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-xl">Suivant</button>
          ) : (
            <button onClick={finish} className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 rounded-xl">Terminer</button>
          )}
        </div>
      </div>
    </div>
  )
}
