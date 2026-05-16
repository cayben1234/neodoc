import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'

interface EQ {
  question_id: string
  questions: {
    id: string; question: string; option_a: string; option_b: string
    option_c: string; option_d: string; option_e: string
    correct_answers: string[]; explanation: string
  }
}

const LETTERS = ['A','B','C','D','E']

export default function Errors({ session }: { session: Session }) {
  const [errors, setErrors] = useState<EQ[]>([])
  const [loading, setLoading] = useState(true)
  const [practicing, setPracticing] = useState(false)
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [finished, setFinished] = useState(false)
  const [results, setResults] = useState<boolean[]>([])

  useEffect(() => { loadErrors() }, [])

  const loadErrors = async () => {
    const { data } = await supabase.from('error_notebook').select('question_id, questions(*)').eq('user_id', session.user.id).order('updated_at', { ascending: false })
    if (data) setErrors(data as any)
    setLoading(false)
  }

  const removeError = async (questionId: string) => {
    await supabase.from('error_notebook').delete().eq('user_id', session.user.id).eq('question_id', questionId)
    setErrors(prev => prev.filter(e => e.question_id !== questionId))
  }

  const toggleAnswer = (letter: string) => {
    if (confirmed) return
    setSelected(prev => prev.includes(letter) ? prev.filter(l => l !== letter) : [...prev, letter])
  }

  const confirm = () => {
    if (selected.length === 0) return
    setConfirmed(true)
    const q = errors[current].questions
    const correct = JSON.stringify(selected.sort()) === JSON.stringify([...q.correct_answers].sort())
    setResults(prev => [...prev, correct])
  }

  const next = () => {
    if (current + 1 >= errors.length) setFinished(true)
    else { setCurrent(prev => prev + 1); setSelected([]); setConfirmed(false) }
  }

  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><p className="text-gray-400">Chargement...</p></div>

  if (practicing && !finished) {
    const q = errors[current].questions
    const isCorrect = confirmed && JSON.stringify(selected.sort()) === JSON.stringify([...q.correct_answers].sort())
    return (
      <div className="min-h-screen bg-gray-950 px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <button onClick={() => setPracticing(false)} className="text-gray-500 hover:text-white text-sm">← Retour</button>
            <span className="text-gray-400 text-sm">{current+1}/{errors.length}</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2 mb-8">
            <div className="bg-red-500 h-2 rounded-full transition-all" style={{width:`${((current+1)/errors.length)*100}%`}} />
          </div>
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 mb-6">
            <p className="text-white text-lg font-semibold">{q.question}</p>
          </div>
          <div className="space-y-3 mb-6">
            {LETTERS.map(letter => {
              const optionText = q[`option_${letter.toLowerCase()}` as keyof typeof q] as string
              if (!optionText) return null
              const isSelected = selected.includes(letter)
              const isCorrectAnswer = q.correct_answers.includes(letter)
              let style = 'border-gray-700 bg-gray-800 text-white hover:border-gray-500'
              if (confirmed) {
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
          {confirmed && q.explanation && (
            <div className={`rounded-xl p-4 mb-6 border ${isCorrect ? 'bg-emerald-900/20 border-emerald-700' : 'bg-red-900/20 border-red-700'}`}>
              <p className="font-semibold mb-1">{isCorrect ? 'Correct !' : 'Incorrect'}</p>
              <p className="text-gray-300 text-sm">{q.explanation}</p>
            </div>
          )}
          {!confirmed ? (
            <button onClick={confirm} disabled={selected.length===0}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-4 rounded-xl transition-colors disabled:opacity-50">Valider</button>
          ) : (
            <button onClick={next}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-4 rounded-xl transition-colors">
              {current+1>=errors.length ? 'Voir les résultats' : 'Suivant →'}
            </button>
          )}
        </div>
      </div>
    )
  }

  if (finished) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-gray-800 text-center space-y-6">
        <h2 className="text-white text-2xl font-black">Session terminée</h2>
        <div className="text-5xl font-black text-emerald-400">{results.filter(Boolean).length}/{errors.length}</div>
        <div className="flex gap-3">
          <button onClick={() => { setPracticing(false); setFinished(false); setCurrent(0); setResults([]) }}
            className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-semibold py-3 rounded-lg transition-colors">Retour</button>
          <Link to="/" className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-white font-semibold py-3 rounded-lg text-center transition-colors">Accueil</Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link to="/" className="text-gray-500 hover:text-white text-sm">← Accueil</Link>
          <h1 className="text-xl font-bold text-red-400">Carnet d'erreurs</h1>
          {errors.length > 0 && (
            <button onClick={() => { setPracticing(true); setCurrent(0); setSelected([]); setConfirmed(false); setResults([]) }}
              className="bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
              S'entraîner ({errors.length})
            </button>
          )}
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-8">
        {errors.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-4">🎉</p>
            <p className="text-white text-xl font-bold">Aucune erreur !</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-400">{errors.length} question{errors.length>1?'s':''} à revoir</p>
            {errors.map(error => (
              <div key={error.question_id} className="bg-gray-900 rounded-xl p-5 border border-gray-800 border-l-4 border-l-red-500">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-white font-medium">{error.questions.question}</p>
                  <button onClick={() => removeError(error.question_id)} className="text-gray-600 hover:text-red-400 text-sm shrink-0 transition-colors">Supprimer</button>
                </div>
                <p className="text-emerald-400 text-sm mt-2">Réponse : {error.questions.correct_answers.join(', ')}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
