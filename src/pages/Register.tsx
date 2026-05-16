import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'

export default function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) setError(error.message)
    else setDone(true)
    setLoading(false)
  }

  if (done) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-5xl font-black text-emerald-400 mb-4">NeoDoc</h1>
        <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800">
          <p className="text-white text-lg">Compte cree !</p>
          <p className="text-gray-400 mt-2">Verifie tes emails pour confirmer.</p>
          <Link to="/login" className="mt-4 block text-emerald-400 hover:underline">Connexion</Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <h1 className="text-5xl font-black text-emerald-400 tracking-tight">NeoDoc</h1>
          <p className="text-gray-400 mt-2">Prepare ton concours de medecine</p>
        </div>
        <form onSubmit={handleRegister} className="bg-gray-900 rounded-2xl p-8 space-y-5 border border-gray-800">
          <h2 className="text-white text-2xl font-bold">Creer un compte</h2>
          {error && <div className="bg-red-900/30 border border-red-700 text-red-400 px-4 py-3 rounded-lg text-sm">{error}</div>}
          <div>
            <label className="text-gray-400 text-sm mb-1 block">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-3 border border-gray-700 focus:border-emerald-500 focus:outline-none"
              placeholder="ton@email.com" required />
          </div>
          <div>
            <label className="text-gray-400 text-sm mb-1 block">Mot de passe</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-3 border border-gray-700 focus:border-emerald-500 focus:outline-none"
              placeholder="minimum 6 caracteres" required minLength={6} />
          </div>
          <button type="submit" disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50">
            {loading ? 'Creation...' : 'Creer mon compte'}
          </button>
          <p className="text-gray-500 text-center text-sm">
            Deja un compte ? <Link to="/login" className="text-emerald-400 hover:underline">Se connecter</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
