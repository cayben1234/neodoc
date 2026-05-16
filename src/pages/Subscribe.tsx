import { Link } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'

export default function Subscribe({ session }: { session: Session }) {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-emerald-400">NeoDoc</h1>
          <p className="text-gray-400 mt-2">Accès illimité à tous les QCMs</p>
        </div>
        <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800 space-y-6">
          <div className="text-center">
            <div className="text-5xl font-black text-white">30€</div>
            <div className="text-gray-400">par mois</div>
          </div>
          <ul className="space-y-3 text-gray-300">
            {['Accès à tous les QCMs','Toutes les matières','Mode entraînement + examen','Carnet d\'erreurs','Résiliable à tout moment'].map(item => (
              <li key={item} className="flex items-center gap-2"><span className="text-emerald-400">✓</span> {item}</li>
            ))}
          </ul>
          <div className="bg-gray-800 rounded-xl p-4 text-center text-gray-400 text-sm">Paiement disponible très bientôt.</div>
          <Link to="/" className="block text-center text-gray-500 hover:text-white text-sm">← Retour</Link>
        </div>
      </div>
    </div>
  )
}
