import { useEffect, useState } from 'react'
import { useReducedMotion } from '../state/store.js'

// Tips shown while loading and on the 3D visit start screen.
export const TIPS = [
  'Les œuvres floues sont des souvenirs à fixer : approchez-vous et ouvrez-les.',
  'Touche E devant une œuvre pour lire sa fiche et écouter Mnémo.',
  'Le portrait au centre de chaque salle pose le quiz. Le réussir ouvre la porte suivante.',
  'Touche M pour la carte : on peut se téléporter dans toute salle déjà ouverte.',
  'Le radar montre les œuvres pas encore vues en doré, et la prochaine étape en rose.',
  'La chasse au trésor cache une lettre par salle. Huit lettres ouvrent le coffre.',
  'La même visite existe en pages accessibles, avec la même progression.',
]

export function useTip(delay = 4500) {
  const reduced = useReducedMotion()
  const [i, setI] = useState(0)
  useEffect(() => {
    if (reduced) return
    const t = setInterval(() => setI((n) => (n + 1) % TIPS.length), delay)
    return () => clearInterval(t)
  }, [reduced, delay])
  return TIPS[i]
}
