import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'

interface EQ {
  question_id: string
  questions: {
    id: string; question: string; option_a: string; option_b: string
    option_c: string; option_d: string; option_e: string
    correct_answers: string[]; explanation: string; chapter_id: string
  }
}

interface Subject { id: string; name: string }
interface Chapter { id: string; name: string; subject_id: string }
const LETTERS = ['A','B','C','D','E']

export default function Errors({ session }: { session: Session }) {
  const [errors, setErrors] = useState<EQ[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [loading, setLoading] = useState(true)
  const [filterSubject, setFilterSubject] = useState('')
  const [filterChapter, setFilterChapter] = useState('')
  const [practicing, setPracticing] = useState(false)
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [finished, setFinished] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const [practiceList, setPracticeList] = useState<EQ[]>([])

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    const { data: s } = await supabase.from('subjects').select('*').order('name')
    const { data: c } = await supabase.from('chapters').select('*').order('name')
    const { data } = await supabase.from('error_notebook').select('question_id, questions(*)').eq('user_id', session.user.id).order('updated_at', { ascending: false })
    if (s) setSubjects(s)
    if (c) setChapters(c)
    if (data) setErrors(data as any)
    setLoading(false)
  }

  const getChapter = (chapterId: string) => chapters.find(c => c.id === chapterId)

  const filteredErrors = errors.filter(e => {
    const chapter = getChapter(e.questions.chapter_id)
    if (filterChapter) return e.questions.chapter_id === filterChapter
    if (filterSubject) return chapter?.subject_id === filterSubject
    return true
  })

  const filteredChapters = filterSubject ? chapters.filter(c => c.subject_id === filterSubject) : []

  const startPractice = () => {
    const list = [...filteredErrors].sort(() => Math.random() - 0.5)
    setPracticeList(list)
    setPracticing(true)
    setCurrent(0)
    setSelected([])
    setConfirmed(false)
    setResults([])
    setFinished(false)
  }

  const toggleAnswer = (letter: string) => {
    if (confirmed) return
    setSelected(prev => prev.includes(letter) ? prev.filter(l => l !== letter) : [...prev, letter])
  }

  const confirm = () => {
    if (selected.length === 0) return
    setConfirmed(true)
    const q = practiceList[current].questions
    const correct = JSON.stringify(selected.sort()) === JSON.stringify([...q.correct_answers].sort())
    setResults(prev => [...prev, correct])
  }

  const next = () => {
    if (current + 1 >= practiceList.length) setFinished(true)
    else { setCurrent(prev => prev + 1); setSelected([]); setConfirmed(false) }
  }

  const removeError = async (questionId: string) => {
    await supabase.from('error_notebook').delete().eq('user_id', session.user.id).eq('question_id', questionId)
    setErrors(prev => prev.filter(e => e.question_id !== questionId))
  }

  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><p className="text-gray-400">Chargement...</p></div>

  if (practicing && !finished) {
    const q = practiceList[current].questions
    const isCorrect = confirmed && JSON.stringify(selected.sort()) === JSON.stringify([...q.correct_answers].sort())
    return (
      <div className="min-h-screen bg-gray-950 px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <button onClick={() => setPracticing(false)} className="text-gray-500 hover:text-white text-sm">Retour</button>
            <span className="text-gray-400 text-sm">{current+1}/{practiceList.length}</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2 mb-8">
            <div className="bg-red-500 h-2 rounded-full" style={{width: ((current+1)/practiceList.length*100)+'%'}} />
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
              if (confirmed) {
                if (isOk) style = 'border-emerald-500 bg-emerald-900/30 text-white'
                else if (isSel) style = 'border-red-500 bg-red-900/30 text-white'
              } else if (isSel) style = 'border-emerald-500 bg-emerald-900/20 text-white'
              return <button key={letter} onClick={() => toggleAnswer(letter)} className={'w-full text-left px-5 py-4 rounded-xl border ' + style}><span className="font-bold mr-3">{letter}.</span>{opt}</button>
            })}
          </div>
          {confirmed && q.explanation && (
            <div className={'rounded-xl p-4 mb-6 border ' + (isCorrect ? 'bg-emerald-900/20 border-emerald-700' : 'bg-red-900/20 border-red-700')}>
              <p className="font-semibold mb-1">{isCorrect ? 'Correct' : 'Incorrect'}</p>
              <p className="text-gray-300 text-sm">{q.explanation}</p>
            </div>
          )}
          {!confirmed ? (
            <button onClick={confirm} disabled={selected.length===0} className="w-full bg-emerald-500 text-white font-bold py-4 rounded-xl disabled:opacity-50">Valider</button>
          ) : (
            <button onClick={next} className="w-full bg-gray-700 text-white font-bold py-4 rounded-xl">{current+1>=practiceList.length ? 'Voir les resultats' : 'Suivant'}</button>
          )}
        </div>
      </div>
    )
  }

  if (finished) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-gray-800 text-center space-y-4">
        <h2 className="text-white text-2xl font-black">Session terminee</h2>
        <div className="text-5xl font-black text-emerald-400">{results.filter(Boolean).length}/{practiceList.length}</div>
        <div className="flex gap-3">
          <button onClick={() => { setPracticing(false); setFinished(false) }} className="flex-1 bg-gray-800 text-white font-semibold py-3 rounded-lg">Retour</button>
          <Link to="/" className="flex-1 bg-emerald-500 text-white font-semibold py-3 rounded-lg text-center">Accueil</Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link to="/" className="text-gray-500 hover:text-white text-sm">Accueil</Link>
          <h1 className="text-xl font-bold text-red-400">Carnet d'erreurs</h1>
          {filteredErrors.length > 0 && (
            <button onClick={startPractice} className="bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2 rounded-lg text-sm">
              S'entrainer ({filteredErrors.length})
            </button>
          )}
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        <div className="flex gap-3 flex-wrap">
          <select value={filterSubject} onChange={e => { setFilterSubject(e.target.value); setFilterChapter('') }}
            className="bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-red-500 focus:outline-none text-sm">
            <option value="">Toutes les matieres ({errors.length})</option>
            {subjects.map(s => {
              const count = errors.filter(e => getChapter(e.questions.chapter_id)?.subject_id === s.id).length
              if (count === 0) return null
              return <option key={s.id} value={s.id}>{s.name} ({count})</option>
            })}
          </select>
          {filterSubject && filteredChapters.length > 0 && (
            <select value={filterChapter} onChange={e => setFilterChapter(e.target.value)}
              className="bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-red-500 focus:outline-none text-sm">
              <option value="">Tous les chapitres</option>
              {filteredChapters.map(c => {
                const count = errors.filter(e => e.questions.chapter_id === c.id).length
                if (count === 0) return null
                return <option key={c.id} value={c.id}>{c.name} ({count})</option>
              })}
            </select>
          )}
        </div>

        {filteredErrors.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-4">🎉</p>
            <p className="text-white text-xl font-bold">Aucune erreur !</p>
          </div>
        ) : (
          <div className="space-y-6">
            {subjects.map(subject => {
              const subjectErrors = filteredErrors.filter(e => getChapter(e.questions.chapter_id)?.subject_id === subject.id)
              if (subjectErrors.length === 0) return null
              return (
                <div key={subject.id}>
                  <h3 className="text-white font-bold text-lg mb-3 border-b border-gray-800 pb-2">{subject.name}</h3>
                  {chapters.filter(c => c.subject_id === subject.id).map(chapter => {
                    const chapterErrors = subjectErrors.filter(e => e.questions.chapter_id === chapter.id)
                    if (chapterErrors.length === 0) return null
                    return (
                      <div key={chapter.id} className="mb-4">
                        <h4 className="text-gray-400 text-sm font-semibold mb-2 ml-2">{chapter.name} ({chapterErrors.length})</h4>
                        <div className="space-y-2">
                          {chapterErrors.map(error => (
                            <div key={error.question_id} className="bg-gray-900 rounded-xl p-4 border border-gray-800 border-l-4 border-l-red-500">
                              <div className="flex items-start justify-between gap-4">
                                <p className="text-white text-sm">{error.questions.question}</p>
                                <button onClick={() => removeError(error.question_id)} className="text-gray-600 hover:text-red-400 text-xs shrink-0">Suppr</button>
                              </div>
                              <p className="text-emerald-400 text-xs mt-1">Rep: {error.questions.correct_answers.join(', ')}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}