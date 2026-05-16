import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'

interface Subject { id: string; name: string }
interface Chapter { id: string; name: string; subject_id: string }
interface Question { id: string; question: string; option_a: string; option_b: string; option_c: string; option_d: string; option_e: string; correct_answers: string[]; explanation: string; chapter_id: string }

export default function Admin({ session }: { session: Session }) {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [tab, setTab] = useState<'questions'|'subjects'|'chapters'|'overview'>('overview')
  const [newSubject, setNewSubject] = useState('')
  const [newChapter, setNewChapter] = useState('')
  const [newChapterSubject, setNewChapterSubject] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [filterChapter, setFilterChapter] = useState('')
  const [q, setQ] = useState({ subject_id:'', chapter_id:'', question:'', option_a:'', option_b:'', option_c:'', option_d:'', option_e:'', correct_answers:[] as string[], explanation:'' })
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [editingQ, setEditingQ] = useState<Question|null>(null)

  useEffect(() => { checkAdmin(); loadData() }, [])

  const checkAdmin = async () => {
    const { data } = await supabase.from('profiles').select('is_admin').eq('id', session.user.id).single()
    setIsAdmin(data?.is_admin || false)
  }

  const loadData = async () => {
    const { data: s } = await supabase.from('subjects').select('*').order('name')
    const { data: c } = await supabase.from('chapters').select('*').order('name')
    const { data: qs } = await supabase.from('questions').select('*').order('created_at', { ascending: false })
    if (s) setSubjects(s)
    if (c) setChapters(c)
    if (qs) setQuestions(qs)
  }

  const addSubject = async () => {
    if (!newSubject.trim()) return
    await supabase.from('subjects').insert({ name: newSubject.trim() })
    setNewSubject(''); loadData()
  }

  const addChapter = async () => {
    if (!newChapter.trim() || !newChapterSubject) return
    await supabase.from('chapters').insert({ name: newChapter.trim(), subject_id: newChapterSubject })
    setNewChapter(''); loadData()
  }

  const deleteSubject = async (id: string) => {
    if (!confirm('Supprimer cette matiere et tous ses chapitres/questions ?')) return
    await supabase.from('subjects').delete().eq('id', id); loadData()
  }

  const deleteChapter = async (id: string) => {
    if (!confirm('Supprimer ce chapitre et toutes ses questions ?')) return
    await supabase.from('chapters').delete().eq('id', id); loadData()
  }

  const deleteQuestion = async (id: string) => {
    if (!confirm('Supprimer cette question ?')) return
    await supabase.from('questions').delete().eq('id', id); loadData()
  }

  const toggleCorrect = (letter: string) => {
    setQ(prev => ({ ...prev, correct_answers: prev.correct_answers.includes(letter) ? prev.correct_answers.filter(l => l !== letter) : [...prev.correct_answers, letter] }))
  }

  const saveQuestion = async () => {
    if (!q.question || !q.chapter_id || q.correct_answers.length === 0) return
    setLoading(true)
    if (editingQ) {
      await supabase.from('questions').update({ chapter_id: q.chapter_id, question: q.question, option_a: q.option_a, option_b: q.option_b, option_c: q.option_c, option_d: q.option_d, option_e: q.option_e, correct_answers: q.correct_answers, explanation: q.explanation }).eq('id', editingQ.id)
      setEditingQ(null)
    } else {
      await supabase.from('questions').insert({ chapter_id: q.chapter_id, question: q.question, option_a: q.option_a, option_b: q.option_b, option_c: q.option_c, option_d: q.option_d, option_e: q.option_e, correct_answers: q.correct_answers, explanation: q.explanation })
    }
    setSaved(true)
    setQ({ subject_id: q.subject_id, chapter_id: q.chapter_id, question:'', option_a:'', option_b:'', option_c:'', option_d:'', option_e:'', correct_answers:[], explanation:'' })
    setTimeout(() => setSaved(false), 2000)
    setLoading(false); loadData()
  }

  const startEdit = (question: Question) => {
    const chapter = chapters.find(c => c.id === question.chapter_id)
    const subject = chapter ? subjects.find(s => s.id === chapter.subject_id) : null
    setQ({ subject_id: subject?.id || '', chapter_id: question.chapter_id, question: question.question, option_a: question.option_a, option_b: question.option_b, option_c: question.option_c, option_d: question.option_d, option_e: question.option_e || '', correct_answers: question.correct_answers, explanation: question.explanation || '' })
    setEditingQ(question)
    setTab('questions')
  }

  if (!isAdmin) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center"><p className="text-white text-xl">Acces refuse</p><Link to="/" className="text-emerald-400 hover:underline mt-2 block">Retour</Link></div>
    </div>
  )

  const filteredChapters = chapters.filter(c => c.subject_id === q.subject_id)
  const overviewChapters = filterSubject ? chapters.filter(c => c.subject_id === filterSubject) : chapters
  const overviewQuestions = questions.filter(q => {
    if (filterChapter) return q.chapter_id === filterChapter
    if (filterSubject) return overviewChapters.some(c => c.id === q.chapter_id)
    return true
  })

  const getChapterName = (id: string) => chapters.find(c => c.id === id)?.name || ''
  const getSubjectName = (chapterId: string) => {
    const chapter = chapters.find(c => c.id === chapterId)
    return chapter ? subjects.find(s => s.id === chapter.subject_id)?.name || '' : ''
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link to="/" className="text-gray-500 hover:text-white text-sm">← Accueil</Link>
          <h1 className="text-xl font-bold text-yellow-400">Administration</h1>
          <div className="w-16" />
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex gap-2 mb-8 flex-wrap">
          {(['overview','questions','subjects','chapters'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${tab===t ? 'bg-yellow-500 text-black' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
              {t==='overview' ? `Vue d'ensemble (${questions.length})` : t==='questions' ? editingQ ? 'Modifier QCM' : 'Ajouter QCM' : t==='subjects' ? 'Matieres' : 'Chapitres'}
            </button>
          ))}
        </div>

        {tab==='overview' && (
          <div className="space-y-6">
            <div className="flex gap-3 flex-wrap">
              <select value={filterSubject} onChange={e => { setFilterSubject(e.target.value); setFilterChapter('') }}
                className="bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-yellow-500 focus:outline-none">
                <option value="">Toutes les matieres ({questions.length} QCMs)</option>
                {subjects.map(s => {
                  const count = questions.filter(q => chapters.filter(c => c.subject_id === s.id).some(c => c.id === q.chapter_id)).length
                  return <option key={s.id} value={s.id}>{s.name} ({count})</option>
                })}
              </select>
              {filterSubject && (
                <select value={filterChapter} onChange={e => setFilterChapter(e.target.value)}
                  className="bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-yellow-500 focus:outline-none">
                  <option value="">Tous les chapitres</option>
                  {overviewChapters.map(c => {
                    const count = questions.filter(q => q.chapter_id === c.id).length
                    return <option key={c.id} value={c.id}>{c.name} ({count})</option>
                  })}
                </select>
              )}
            </div>

            <p className="text-gray-400 text-sm">{overviewQuestions.length} question{overviewQuestions.length > 1 ? 's' : ''}</p>

            <div className="space-y-3">
              {overviewQuestions.map((question, i) => (
                <div key={question.id} className="bg-gray-900 rounded-xl p-5 border border-gray-800">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded">{getSubjectName(question.chapter_id)}</span>
                        <span className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded">{getChapterName(question.chapter_id)}</span>
                      </div>
                      <p className="text-white font-medium text-sm">{i+1}. {question.question}</p>
                      <p className="text-emerald-400 text-xs mt-1">Reponse : {question.correct_answers.join(', ')}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => startEdit(question)} className="bg-yellow-600 hover:bg-yellow-500 text-white text-xs px-3 py-1 rounded-lg transition-colors">Modifier</button>
                      <button onClick={() => deleteQuestion(question.id)} className="bg-red-800 hover:bg-red-700 text-white text-xs px-3 py-1 rounded-lg transition-colors">Supprimer</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab==='subjects' && (
          <div className="space-y-6">
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h3 className="text-white font-bold mb-4">Ajouter une matiere</h3>
              <div className="flex gap-3">
                <input value={newSubject} onChange={e => setNewSubject(e.target.value)} placeholder="Ex: Anatomie..."
                  className="flex-1 bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-yellow-500 focus:outline-none" />
                <button onClick={addSubject} className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-2 rounded-lg">Ajouter</button>
              </div>
            </div>
            <div className="space-y-2">
              {subjects.map(s => {
                const count = questions.filter(q => chapters.filter(c => c.subject_id === s.id).some(c => c.id === q.chapter_id)).length
                return (
                  <div key={s.id} className="bg-gray-900 rounded-lg px-5 py-3 border border-gray-800 flex items-center justify-between">
                    <div><span className="text-white">{s.name}</span><span className="text-gray-500 text-sm ml-2">({count} QCMs)</span></div>
                    <button onClick={() => deleteSubject(s.id)} className="text-red-400 hover:text-red-300 text-sm">Supprimer</button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {tab==='chapters' && (
          <div className="space-y-6">
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h3 className="text-white font-bold mb-4">Ajouter un chapitre</h3>
              <div className="space-y-3">
                <select value={newChapterSubject} onChange={e => setNewChapterSubject(e.target.value)}
                  className="w-full bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-yellow-500 focus:outline-none">
                  <option value="">Choisir une matiere</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <div className="flex gap-3">
                  <input value={newChapter} onChange={e => setNewChapter(e.target.value)} placeholder="Nom du chapitre"
                    className="flex-1 bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-yellow-500 focus:outline-none" />
                  <button onClick={addChapter} className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-2 rounded-lg">Ajouter</button>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {chapters.map(c => {
                const subject = subjects.find(s => s.id === c.subject_id)
                const count = questions.filter(q => q.chapter_id === c.id).length
                return (
                  <div key={c.id} className="bg-gray-900 rounded-lg px-5 py-3 border border-gray-800 flex items-center justify-between">
                    <div><span className="text-white">{c.name}</span><span className="text-gray-500 text-sm ml-2">({subject?.name} - {count} QCMs)</span></div>
                    <button onClick={() => deleteChapter(c.id)} className="text-red-400 hover:text-red-300 text-sm">Supprimer</button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {tab==='questions' && (
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 space-y-5">
            <h3 className="text-white font-bold text-lg">{editingQ ? 'Modifier le QCM' : 'Nouveau QCM'}</h3>
            {editingQ && <div className="bg-yellow-900/30 border border-yellow-700 text-yellow-400 px-4 py-2 rounded-lg text-sm">Mode modification — {editingQ.question.substring(0,50)}...</div>}
            {saved && <div className="bg-emerald-900/30 border border-emerald-700 text-emerald-400 px-4 py-3 rounded-lg">Question enregistree !</div>}
            <div className="grid grid-cols-2 gap-3">
              <select value={q.subject_id} onChange={e => setQ({...q, subject_id:e.target.value, chapter_id:''})}
                className="bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-yellow-500 focus:outline-none">
                <option value="">Matiere</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={q.chapter_id} onChange={e => setQ({...q, chapter_id:e.target.value})} disabled={!q.subject_id}
                className="bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-yellow-500 focus:outline-none disabled:opacity-50">
                <option value="">Chapitre</option>
                {filteredChapters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <textarea value={q.question} onChange={e => setQ({...q, question:e.target.value})} placeholder="Question..." rows={3}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-3 border border-gray-700 focus:border-yellow-500 focus:outline-none resize-none" />
            {(['a','b','c','d','e'] as const).map(letter => (
              <div key={letter} className="flex items-center gap-3">
                <span className="text-yellow-400 font-bold w-6">{letter.toUpperCase()}.</span>
                <input value={q[`option_${letter}`]} onChange={e => setQ({...q, [`option_${letter}`]:e.target.value})} placeholder={`Option ${letter.toUpperCase()}`}
                  className="flex-1 bg-gray-800 text-white rounded-lg px-4 py-2 border border-gray-700 focus:border-yellow-500 focus:outline-none" />
              </div>
            ))}
            <div>
              <p className="text-gray-400 text-sm mb-2">Bonnes reponses :</p>
              <div className="flex gap-2">
                {['A','B','C','D','E'].map(letter => (
                  <button key={letter} onClick={() => toggleCorrect(letter)}
                    className={`w-10 h-10 rounded-lg font-bold transition-colors ${q.correct_answers.includes(letter) ? 'bg-emerald-500 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                    {letter}
                  </button>
                ))}
              </div>
            </div>
            <textarea value={q.explanation} onChange={e => setQ({...q, explanation:e.target.value})} placeholder="Explication (optionnel)..." rows={2}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-3 border border-gray-700 focus:border-yellow-500 focus:outline-none resize-none" />
            <div className="flex gap-3">
              {editingQ && <button onClick={() => { setEditingQ(null); setQ({ subject_id:'', chapter_id:'', question:'', option_a:'', option_b:'', option_c:'', option_d:'', option_e:'', correct_answers:[], explanation:'' }) }} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-lg">Annuler</button>}
              <button onClick={saveQuestion} disabled={loading||!q.question||!q.chapter_id||q.correct_answers.length===0}
                className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-lg transition-colors disabled:opacity-50">
                {loading ? 'Enregistrement...' : editingQ ? 'Sauvegarder les modifications' : 'Enregistrer le QCM'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
