import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Link, useNavigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'

interface Subject { id: string; name: string; chapters: Chapter[] }
interface Chapter { id: string; name: string; subject_id: string; question_count: number }

export default function Dashboard({ session }: { session: Session }) {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    const { data: profile } = await supabase.from('profiles').select('is_admin, is_subscribed').eq('id', session.user.id).single()
    if (profile) { setIsAdmin(profile.is_admin); setIsSubscribed(profile.is_subscribed) }
    const { data: subjectsData } = await supabase.from('subjects').select('id, name').order('name')
    if (subjectsData) {
      const subjectsWithChapters = await Promise.all(subjectsData.map(async (subject) => {
        const { data: chapters } = await supabase.from('chapters').select('id, name, subject_id').eq('subject_id', subject.id).order('name')
        const chaptersWithCount = await Promise.all((chapters || []).map(async (chapter) => {
          const { count } = await supabase.from('questions').select('*', { count: 'exact', head: true }).eq('chapter_id', chapter.id)
          return { ...chapter, question_count: count || 0 }
        }))
        return { ...subject, chapters: chaptersWithCount }
      }))
      setSubjects(subjectsWithChapters)
    }
    setLoading(false)
  }

  const handleLogout = async () => { await supabase.auth.signOut() }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-black text-emerald-400">NeoDoc</h1>
          <div className="flex items-center gap-4">
            {isAdmin && <Link to="/admin" className="text-yellow-400 hover:text-yellow-300 text-sm font-semibold">Admin</Link>}
            <Link to="/errors" className="text-gray-400 hover:text-white text-sm">Mes erreurs</Link>
            <Link to="/exam" className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">Mode Examen</Link>
            <button onClick={handleLogout} className="text-gray-500 hover:text-white text-sm">Déconnexion</button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-8">
        {!isSubscribed && (
          <div className="bg-yellow-900/30 border border-yellow-700 rounded-xl p-5 mb-8 flex items-center justify-between">
            <div>
              <p className="text-yellow-400 font-semibold">Accès limité</p>
              <p className="text-gray-400 text-sm mt-1">Abonne-toi pour accéder à tous les QCMs</p>
            </div>
            <Link to="/subscribe" className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-2 rounded-lg transition-colors">S'abonner — 30€/mois</Link>
          </div>
        )}
        <h2 className="text-xl font-bold text-gray-200 mb-6">Choisir une matière</h2>
        {loading ? <p className="text-gray-500">Chargement...</p> : subjects.length === 0 ? (
          <div className="bg-gray-900 rounded-xl p-8 text-center border border-gray-800">
            <p className="text-gray-400">Aucune matière disponible.</p>
            {isAdmin && <Link to="/admin" className="text-emerald-400 hover:underline mt-2 block">Ajouter des QCMs</Link>}
          </div>
        ) : (
          <div className="space-y-6">
            {subjects.map(subject => (
              <div key={subject.id} className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-800">
                  <h3 className="text-lg font-bold text-white">{subject.name}</h3>
                </div>
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {subject.chapters.map(chapter => (
                    <button key={chapter.id}
                      onClick={() => isSubscribed ? navigate(`/training/${subject.id}/${chapter.id}`) : navigate('/subscribe')}
                      className="text-left bg-gray-800 hover:bg-gray-700 rounded-lg p-4 transition-colors border border-gray-700 hover:border-emerald-600">
                      <p className="text-white font-medium text-sm">{chapter.name}</p>
                      <p className="text-gray-500 text-xs mt-1">{chapter.question_count} question{chapter.question_count > 1 ? 's' : ''}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
