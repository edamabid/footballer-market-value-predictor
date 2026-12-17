import { useEffect, useState } from "react"

/** Fait défiler un nombre de 0 jusqu'à `cible` (ease-out), pour un affichage dynamique. */
export function useCompteur(cible: number, duree = 1200) {
  const [valeur, setValeur] = useState(0)

  useEffect(() => {
    if (!cible) return
    let id = 0
    const debut = performance.now()
    const etape = (t: number) => {
      const p = Math.min((t - debut) / duree, 1)
      setValeur(cible * (1 - Math.pow(1 - p, 4)))
      if (p < 1) id = requestAnimationFrame(etape)
    }
    id = requestAnimationFrame(etape)
    return () => cancelAnimationFrame(id)
  }, [cible, duree])

  return valeur
}
