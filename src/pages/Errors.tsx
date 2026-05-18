import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Session } from '@supabase/supabase-js'

interface Question { id: string; question: string; option_a: string; option_b: string; option_c: string; option_d: string; option_e: string; correct_answers: string[]; explanation: string; year: number }
const LETTERS = ['A','B','C','D','E']

export default function Training({ session }: { session: Session }) {
  const { chapterId } = useParams()
  const [questions, setQuestions] = useState<Question[]>([])
  const [allQuestions, setAllQuestions] = useState<Question[]>([])
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [correctionMode, setCorrectionMode] = useState('immediate')
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('training')
  const [results, setResults] = useState<{correct:boolean;selected:string[]}[]>([])
  const [finished, setFinished] = useState(false)
  const [chapterName, setChapterName] = useState('')
  const [shuffle, setShuffle] = useState(true)
  const [questionCount, setQuestionCount] = useState(0)
  const [maxCount, setMaxCount] = useState(0)
  const [filterYear, setFilterYear] = useState('')
  const [showAnswers, setShowAnswers] = useState(false)

  useEffect(() => { loadQuestions() }, [chapterId])

  const loadQuestions = async () => {
    const { data: chapter } = await supabase.from('chapters').select('name').eq('id', chapterId).single()
    if (chapter) setChapterName(chapter.name)
    const { data } = await supabase.from('questions').select('*').eq('chapter_id', chapterId).order('year', { ascending: true })
    if (data) { setAllQuestions(data); setMaxCount(data.length); setQuestionCount(data.length) }
  }

  const availableYears = [...new Set(allQuestions.map(q => q.year).filter(Boolean))].sort()

  const filteredByYear = filterYear ? allQuestions.filter(q => q.year === Number(filterYear)) : allQuestions

  const startSession = () => {
    let qs = [...filteredByYear]
    if (shuffle) qs = qs.sort(() => Math.random() - 0.5)
    qs = qs.slice(0, questionCount)
    setQuestions(qs)
    setStarted(true)
    setShowAnswers(false)
  }

  useEffect(() => {
    setQuestionCount(filteredByYear.length)
    setMaxCount(filteredByYear.length)
  }, [filterYear, allQuestions.length])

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
    if (!correct) await supabase.from('error_notebook').upsert({ user_id: session.user.id, question_id: q.id, updated_at: new Date().toISOString() })
  }

  const next = () => {
    if (current + 1 >= questions.length) setFinished(true)
    else { setCurrent(prev => prev + 1); setSelected([]); setConfirmed(false) }
  }

  const score = results.filter(r => r.correct).length

  if (!started) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-gray-800 space-y-6">
        <Link to="/" className="text-gray-500 text-sm block">Retour</Link>
        <h2 className="text-white text-2xl font-bold">{chapterName}</h2>
        <p className="text-gray-400">{allQuestions.length} questions disponibles</p>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setMode('training')} className={'px-4 py-3 rounded-lg border text-sm ' + (mode==='training' ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400')}>Entrainement</button>
          <button onClick={() => setMode('read')} className={'px-4 py-3 rounded-lg border text-sm ' + (mode==='read' ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400')}>Lecture / Papier</button>
        </div>

        {availableYears.length > 0 && (
          <div>
            <p className="text-gray-300 text-sm font-semibold mb-2">Filtrer par annee</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setFilterYear('')} className={'px-3 py-1 rounded-full border text-sm ' + (filterYear==='' ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400')}>Toutes</button>
              {availableYears.map(y => (
                <button key={y} onClick={() => setFilterYear(String(y))} className={'px-3 py-1 rounded-full border text-sm ' + (filterYear===String(y) ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400')}>{y}</button>
              ))}
            </div>
            {filterYear && <p className="text-gray-500 text-xs mt-2">{filteredByYear.length} questions pour {filterYear}</p>}
          </div>
        )}

        {maxCount > 0 && (
          <div>
            <p className="text-gray-300 text-sm mb-2">Nombre de questions : {questionCount}</p>
            <input type="range" min={1} max={maxCount} value={questionCount} onChange={e => setQuestionCount(Number(e.target.value))} className="w-full accent-emerald-500" />
          </div>
        )}

        <label className="flex items-center gap-3 text-gray-300 text-sm cursor-pointer">
          <input type="checkbox" checked={shuffle} onChange={e => setShuffle(e.target.checked)} className="accent-emerald-500" />
          Melanger les questions
        </label>

        {mode === 'training' && (
          <div className="space-y-2">
            <button onClick={() => setCorrectionMode('immediate')} className={'w-full text-left px-4 py-3 rounded-lg border ' + (correctionMode==='immediate' ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400')}>Correction immediate</button>
            <button onClick={() => setCorrectionMode('end')} className={'w-full text-left px-4 py-3 rounded-lg border ' + (correctionMode==='end' ? 'border-emerald-500 bg-emerald-900/30 text-white' : 'border-gray-700 text-gray-400')}>Correction a la fin</button>
          </div>
        )}

        <button onClick={startSession} disabled={filteredByYear.length===0} className="w-full bg-emerald-500 text-white font-bold py-3 rounded-lg disabled:opacity-50">
          {mode === 'read' ? 'Voir les QCMs' : 'Commencer'}
        </button>
      </div>
    </div>
  )

  if (mode === 'read') return (
    <div className="min-h-screen bg-gray-950 px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => setStarted(false)} className="text-gray-500 hover:text-white text-sm">Retour</button>
          <h2 className="text-white text-lg font-bold">{chapterName} {filterYear ? '— ' + filterYear : ''}</h2>
          <span className="text-gray-400 text-sm">{questions.length} QCMs</span>
        </div>

        <div className="space-y-6 mb-12">
          {questions.map((q, i) => (
            <div key={q.id} className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
              {q.year && <span className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded mb-3 inline-block">{q.year}</span>}
              <p className="text-white font-semibold mb-4">{i+1}. {q.question}</p>
              <div className="space-y-2">
                {LETTERS.map(letter => {
                  const opt = (q as any)['option_' + letter.toLowerCase()]
                  if (!opt) return null
                  const isCorrect = showAnswers && q.correct_answers.includes(letter)
                  return (
                    <div key={letter} className={'px-4 py-3 rounded-lg border text-sm ' + (isCorrect ? 'border-emerald-500 bg-emerald-900/20 text-white' : 'border-gray-700 text-gray-400')}>
                      <span className="font-bold mr-2">{letter}.</span>{opt}
                      {isCorrect && <span className="ml-2 text-emerald-400 font-bold">✓</span>}
                    </div>
                  )
                })}
              </div>
              {showAnswers && q.explanation && (
                <div className="mt-3 bg-gray-800 rounded-lg p-3 text-gray-300 text-sm italic">{q.explanation}</div>
              )}
            </div>
          ))}
        </div>

        <div className="sticky bottom-6">
          <button onClick={() => setShowAnswers(!showAnswers)}
            className={'w-full font-bold py-4 rounded-xl transition-colors ' + (showAnswers ? 'bg-gray-700 text-white' : 'bg-emerald-500 text-white')}>
            {showAnswers ? 'Masquer les corrections' : 'Voir toutes les corrections'}
          </button>
        </div>
      </div>
    </div>
  )

  if (finished) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-gray-800 text-center space-y-4">
        <h2 className="text-white text-3xl font-black">Resultats</h2>
        <div className="text-6xl font-black text-emerald-400">{score}/{questions.length}</div>
        <p className="text-gray-400">{Math.round((score/questions.length)*100)}%</p>
        {correctionMode === 'end' && (
          <div className="text-left space-y-3 max-h-80 overflow-y-auto mt-4">
            {questions.map((q,i) => (
              <div key={q.id} className={'rounded-lg p-3 border ' + (results[i]?.correct ? 'border-emerald-700 bg-emerald-900/20' : 'border-red-700 bg-red-900/20')}>
                <p className="text-white text-xs font-medium">{i+1}. {q.question}</p>
                <p className="text-gray-400 text-xs mt-1">Rep: {results[i]?.selected.join(', ')} | Correct: {q.correct_answers.join(', ')}</p>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-3">
          <Link to="/" className="flex-1 bg-gray-800 text-white font-semibold py-3 rounded-lg text-center">Accueil</Link>
          <button onClick={() => { setStarted(false); setFinished(false); setCurrent(0); setResults([]); setSelected([]); setConfirmed(false) }} className="flex-1 bg-emerald-600 text-white font-semibold py-3 rounded-lg">Recommencer</button>
        </div>
      </div>
    </div>
  )

  const q = questions[current]
  const isCorrect = confirmed && JSON.stringify(selected.sort()) === JSON.stringify([...q.correct_answers].sort())

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-between mb-6">
          <button onClick={() => { setStarted(false); setCurrent(0); setSelected([]); setConfirmed(false); setResults([]) }} className="text-gray-500 text-sm">Retour</button>
          <div className="flex items-center gap-3">
            {q.year && <span className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded">{q.year}</span>}
            <span className="text-gray-400 text-sm">{current+1}/{questions.length}</span>
          </div>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-2 mb-8">
          <div className="bg-emerald-500 h-2 rounded-full" style={{width: ((current+1)/questions.length*100)+'%'}} />
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 mb-6">
          <p className="text-white text-lg font-semibold">{q.question}</p>
        </div>
        <div className="space-y-3 mb-6">
          {LETTERS.map(letter => {
            const opt = (q as any)['option_' + letter.toLowerCase()]
            if (!opt) return null
            const isSel = selected.includes(letter)
            const isOk = q.correct_answers.includes(letter)
            let style = 'border-gray-700 bg-gray-800 text-white'
            if (confirmed && correctionMode === 'immediate') {
              if (isOk) style = 'border-emerald-500 bg-emerald-900/30 text-white'
              else if (isSel) style = 'border-red-500 bg-red-900/30 text-white'
            } else if (isSel) style = 'border-emerald-500 bg-emerald-900/20 text-white'
            return <button key={letter} onClick={() => toggleAnswer(letter)} className={'w-full text-left px-5 py-4 rounded-xl border ' + style}><span className="font-bold mr-3">{letter}.</span>{opt}</button>
          })}
        </div>
        {confirmed && correctionMode === 'immediate' && q.explanation && (
          <div className={'rounded-xl p-4 mb-6 border ' + (isCorrect ? 'bg-emerald-900/20 border-emerald-700' : 'bg-red-900/20 border-red-700')}>
            <p className="font-semibold mb-1">{isCorrect ? 'Correct' : 'Incorrect'}</p>
            <p className="text-gray-300 text-sm">{q.explanation}</p>
          </div>
        )}
        {!confirmed ? (
          <button onClick={confirm} disabled={selected.length===0} className="w-full bg-emerald-500 text-white font-bold py-4 rounded-xl disabled:opacity-50">Valider</button>
        ) : (
          <button onClick={next} className="w-full bg-gray-700 text-white font-bold py-4 rounded-xl">{current+1>=questions.length ? 'Voir les resultats' : 'Suivant'}</button>
        )}
      </div>
    </div>
  )
}