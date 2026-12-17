import { useEffect, useState } from "react"
import { Pencil, RotateCcw, Sparkles } from "lucide-react"

import { CarteJoueur } from "@/components/carte-joueur"
import { useCompteur } from "@/hooks/use-compteur"
import { PROFIL_VIDE, formaterValeur, predire, verifier, type Profil, type Resultat } from "@/lib/joueur"

type Phase = "saisie" | "rotation" | "resultat"
type Info = { r2_test: number; mape_test: number; nb_joueurs: number }

const DUREE_ROTATION = 2600 // 3 tours et demi
const DUREE_RETOUR = 900

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function App() {
  const [profil, setProfil] = useState<Profil>(PROFIL_VIDE)
  const [erreurs, setErreurs] = useState<(keyof Profil)[]>([])
  const [phase, setPhase] = useState<Phase>("saisie")
  const [resultat, setResultat] = useState<Resultat | null>(null)
  const [rotation, setRotation] = useState(0)
  const [duree, setDuree] = useState(DUREE_ROTATION)
  const [message, setMessage] = useState("")
  const [info, setInfo] = useState<Info | null>(null)

  useEffect(() => {
    fetch("/api/info").then((r) => (r.ok ? r.json() : null)).then(setInfo).catch(() => setInfo(null))
  }, [])

  const changer = (p: Profil) => {
    setProfil(p)
    if (erreurs.length) setErreurs(verifier(p))
  }

  const estimer = async () => {
    const e = verifier(profil)
    setErreurs(e)
    if (e.length) {
      setMessage("Complète les champs en rouge (notes entre 1 et 99, âge entre 16 et 45).")
      return
    }
    setMessage("")
    setResultat(null)
    setPhase("rotation")
    setDuree(DUREE_ROTATION)
    setRotation((r) => r + 1260) // 3,5 tours : on termine sur le dos de la carte

    try {
      const [res] = await Promise.all([predire(profil), attendre(DUREE_ROTATION)])
      setResultat(res)
      setPhase("resultat")
    } catch {
      setMessage("Impossible de joindre l'API. Le serveur Python est-il lancé (port 8000) ?")
      setDuree(DUREE_RETOUR)
      setRotation((r) => r + 180)
      setPhase("saisie")
    }
  }

  const retourner = (vider: boolean) => {
    setDuree(DUREE_RETOUR)
    setRotation((r) => r + 180)
    setPhase("saisie")
    setTimeout(() => {
      setResultat(null)
      if (vider) setProfil(PROFIL_VIDE)
    }, DUREE_RETOUR / 2)
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#04060d] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(40,80,200,0.28),transparent_60%),radial-gradient(ellipse_at_50%_10%,rgba(212,168,74,0.12),transparent_50%)]" />

      <div className="relative mx-auto flex max-w-xl flex-col items-center px-4 pb-10 pt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-200/70">FIFA 21 · Modèle XGBoost</p>
        <h1 className="mt-2 text-center text-4xl font-bold tracking-tight">Combien vaut ton joueur ?</h1>

        <ZoneValeur phase={phase} resultat={resultat} />

        <div className="max-[400px]:scale-[0.88]">
          <CarteJoueur
            profil={profil}
            onChange={changer}
            erreurs={erreurs}
            resultat={resultat}
            rotation={rotation}
            duree={duree}
            enRotation={phase === "rotation"}
          />
        </div>

        <div className="mt-8 flex min-h-12 flex-wrap justify-center gap-3">
          {phase === "saisie" && (
            <button onClick={estimer} className="bouton-or">
              <Sparkles className="h-5 w-5" /> Estimer la valeur
            </button>
          )}
          {phase === "resultat" && (
            <>
              <button onClick={() => retourner(false)} className="bouton-contour">
                <Pencil className="h-4 w-4" /> Modifier le profil
              </button>
              <button onClick={() => retourner(true)} className="bouton-contour">
                <RotateCcw className="h-4 w-4" /> Nouvelle carte
              </button>
            </>
          )}
        </div>

        {message && <p role="alert" className="mt-4 text-center text-sm text-red-300">{message}</p>}

        {info && (
          <p className="mt-8 text-center text-xs text-white/40">
            Modèle entraîné sur {info.nb_joueurs.toLocaleString("fr-FR")} joueurs · R² = {info.r2_test.toLocaleString("fr-FR")} ·
            erreur moyenne ≈ {info.mape_test.toLocaleString("fr-FR")} %
          </p>
        )}
      </div>
    </main>
  )
}

/** Zone au-dessus de la carte : la valeur apparaît avec un compteur animé. */
function ZoneValeur({ phase, resultat }: { phase: Phase; resultat: Resultat | null }) {
  const valeur = useCompteur(resultat?.valeur ?? 0, 1400)

  return (
    <div className="flex h-[132px] flex-col items-center justify-center text-center">
      {phase === "saisie" && (
        <p className="text-sm text-white/55">Remplis la carte, puis lance l'estimation.</p>
      )}
      {phase === "rotation" && (
        <p className="animate-pulse text-sm uppercase tracking-[0.3em] text-amber-200/80">Analyse du profil…</p>
      )}
      {phase === "resultat" && resultat && (
        <div className="apparition">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-100/70">Valeur marchande estimée</p>
          <p className="texte-or text-6xl font-bold leading-tight tabular-nums">{formaterValeur(valeur)}</p>
          <p className="text-xs text-white/50">
            Fourchette : {formaterValeur(resultat.min)} – {formaterValeur(resultat.max)}
          </p>
        </div>
      )}
    </div>
  )
}
