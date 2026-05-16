import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Session } from '@supabase/supabase-js'

interface Question {
  id: string; question: string; option_a: string; option_b: string
  option_c: string; option_d: string; option_e: string
  correct_answers: string[]; explanation: string
}

const LETTERS = ['A','B','C','D','E']

export default function Training({ session }: { session: Session }) {
  const { chapterId } = useParams()
  const [questions, setQuestions] = useState<Question[]>([])
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [correctionMode, setCorrectionMode] = useState<'immediate'|'end'>('immediate')
  const [started, setStarted] = useState(false)
  const [results, setResults] = useState<{correct:boolean;selected:string[]}[]>([])
  const [finished, setFinished] = useState(false)
  const [chapterName, setChapterName] = useState('')

  useEffect(() => { loadQuestions() }, [chapterId])

  const loadQuestions = async () => {
    const { data: chapter } = await supabase.from('chapters').select('name').eq('id', chapterId).single()
    if (chapter) setChapterName(chapter.name)
    const { data } = await supabase.from('questions').select('*').eq('chapter_id', chapterId).order('created_at')
    if (data) setQuestions(data)
  }

  const toggleAnswer = (letter: string) => {
    if (confirmed) return
    setSelected(prev => prev.includes(letter) ? prev.filter(l => l !== letter) : [...prev, letter])
  }

  const confirm = async () => {
    if (selected.length === 0) return
    setConfirmed(true)
    const q = questions[current]
    const correct = JSON.stringify(selected.sort()) === JSON.stringify([...q.correct_answers].sort())
    setResults(prev => [...prev, { correct, selected }])
    if (!correct) {
      await supabase.from('error_notebook').upsert({ user_id: session.user.id, question_id: q.id, updated_at: new Date().toISOString() })
    }
  }

  const next = () => {
    if (current + 1 >= questions.length) setFinished(true)
    else { setCurrent(prev => prev + 1); setSelected([]); setConfirmed(false) }
  }

  const score = results.filter(r => r.correct).length

  if (!started) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-gray-800 space-y-6">
        <div>
          <Link to="/" className="text-gray-500 hover:text-white text-sm">← Retour</Link>
          <h2 className="text-white text-2xl font-bold mt-3">{chapterName}</h2>
          <p className="text-gray-400 mt-1">{questions.length} questions</p>
        </div>
        <div>
          <p className="text-gray-300 font-semibold mb-3">Mode de correction</p>
          <div className="space-y-2">
            <button onClick={() => setCorrectionMode('immediate')}
              className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${correctionMode==='immediate' ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400'}`}>
              Correction immédiate
            </button>
            <button onClick={() => setCorrectionMode('end')}
              className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${correctionMode==='end' ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400'}`}>
              Correction à la fin
            </button>
          </div>
        </div>
        <button onClick={() => setStarted(true)} disabled={questions.length===0}
          className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50">
          Commencer
        </button>
      </div>
    </div>
  )

  if (finished) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-gray-800 text-center space-y-6">
        <h2 className="text-white text-3xl font-black">Résultats</h2>
        <div className="text-6xl font-black text-emerald-400">{score}/{questions.length}</div>
        <p className="text-gray-400">{Math.round((score/questions.length)*100)}% de réussite</p>
        {correctionMode==='end' && (
          <div className="text-left space-y-4">
            {questions.map((q,i) => (
              <div key={q.id} className={`rounded-lg p-4 border ${results[i]?.correct ? 'border-emerald-700 bg-emerald-900/20' : 'border-red-700 bg-red-900/20'}`}>
                <p className="text-white text-sm font-medium">{i+1}. {q.question}</p>
                <p className="text-gray-400 text-xs mt-1">Ta réponse: {results[i]?.selected.join(', ')} | Correct: {q.correct_answers.join(', ')}</p>
                {q.explanation && <p className="text-gray-300 text-xs mt-2 italic">{q.explanation}</p>}
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-3">
          <Link to="/" className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-semibold py-3 rounded-lg text-center transition-colors">Accueil</Link>
          <Link to="/errors" className="flex-1 bg-red-900/50 hover:bg-red-900 text-red-400 font-semibold py-3 rounded-lg text-center transition-colors">Mes erreurs</Link>
        </div>
      </div>
    </div>
  )

  const q = questions[current]
  const isCorrect = confirmed && JSON.stringify(selected.sort()) === JSON.stringify([...q.correct_answers].sort())

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="text-gray-500 hover:text-white text-sm">← Retour</Link>
          <span className="text-gray-400 text-sm">{current+1}/{questions.length}</span>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-2 mb-8">
          <div className="bg-emerald-500 h-2 rounded-full transition-all" style={{width:`${((current+1)/questions.length)*100}%`}} />
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 mb-6">
          <p className="text-white text-lg font-semibold leading-relaxed">{q.question}</p>
        </div>
        <div className="space-y-3 mb-6">
          {LETTERS.map(letter => {
            const optionText = q[`option_${letter.toLowerCase()}` as keyof Question] as string
            if (!optionText) return null
            const isSelected = selected.includes(letter)
            const isCorrectAnswer = q.correct_answers.includes(letter)
            let style = 'border-gray-700 bg-gray-800 text-white hover:border-gray-500'
            if (confirmed && correctionMode==='immediate') {
              if (isCorrectAnswer) style = 'border-emerald-500 bg-emerald-900/30 text-white'
              else if (isSelected && !isCorrectAnswer) style = 'border-red-500 bg-red-900/30 text-white'
            } else if (isSelected) style = 'border-emerald-500 bg-emerald-900/20 text-white'
            return (
              <button key={letter} onClick={() => toggleAnswer(letter)}
                className={`w-full text-left px-5 py-4 rounded-xl border transition-all ${style}`}>
                <span className="font-bold mr-3">{letter}.</span>{optionText}
              </button>
            )
          })}
        </div>
        {confirmed && correctionMode==='immediate' && q.explanation && (
          <div className={`rounded-xl p-4 mb-6 border ${isCorrect ? 'bg-emerald-900/20 border-emerald-700' : 'bg-red-900/20 border-red-700'}`}>
            <p className="font-semibold mb-1">{isCorrect ? 'Correct !' : 'Incorrect'}</p>
            <p className="text-gray-300 text-sm">{q.explanation}</p>
          </div>
        )}
        {!confirmed ? (
          <button onClick={confirm} disabled={selected.length===0}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-4 rounded-xl transition-colors disabled:opacity-50">
            Valider
          </button>
        ) : (
          <button onClick={next}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-4 rounded-xl transition-colors">
            {current+1>=questions.length ? 'Voir les résultats' : 'Question suivante →'}
          </button>
        )}
      </div>
    </div>
  )
}
