import { useRef, type ReactNode, type PointerEvent } from "react"
import { Loader2, Star, UserRound } from "lucide-react"

import { ShaderAnimation } from "@/components/ui/shader-animation"
import { cn } from "@/lib/utils"
import {
  POSTES, STATS, formaterValeur, libellePoste,
  type Profil, type Resultat,
} from "@/lib/joueur"

type Props = {
  profil: Profil
  onChange: (p: Profil) => void
  erreurs: (keyof Profil)[]
  resultat: Resultat | null
  rotation: number
  duree: number
  enRotation: boolean
}

const TILT_MAX = 14

export function CarteJoueur({ profil, onChange, erreurs, resultat, rotation, duree, enRotation }: Props) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)

  // Inclinaison 3D qui suit la souris (sans re-rendu React)
  const bouger = (e: PointerEvent<HTMLDivElement>) => {
    const scene = sceneRef.current, tilt = tiltRef.current
    if (!scene || !tilt || enRotation) return
    const r = scene.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    tilt.style.transform = `rotateX(${(0.5 - y) * TILT_MAX}deg) rotateY(${(x - 0.5) * TILT_MAX}deg)`
    scene.style.setProperty("--mx", `${x * 100}%`)
    scene.style.setProperty("--my", `${y * 100}%`)
    scene.style.setProperty("--reflet", "1")
  }
  const quitter = () => {
    if (tiltRef.current) tiltRef.current.style.transform = "rotateX(0deg) rotateY(0deg)"
    sceneRef.current?.style.setProperty("--reflet", "0")
  }

  return (
    <div
      ref={sceneRef}
      onPointerMove={bouger}
      onPointerLeave={quitter}
      className="carte-scene relative mx-auto h-[530px] w-[340px] [perspective:1400px]"
    >
      <div ref={tiltRef} className="h-full w-full transition-transform duration-200 ease-out [transform-style:preserve-3d]">
        <div
          className="relative h-full w-full [transform-style:preserve-3d]"
          style={{
            transform: `rotateY(${rotation}deg)`,
            transition: `transform ${duree}ms cubic-bezier(0.65, 0, 0.25, 1)`,
          }}
        >
          <Face>
            <FaceSaisie profil={profil} onChange={onChange} erreurs={erreurs} />
          </Face>
          <Face dos>
            <FaceResultat profil={profil} resultat={resultat} />
          </Face>
        </div>
      </div>
    </div>
  )
}

/* ---------- Enveloppe d'une face : bord doré, shader, reflet ---------- */

function Face({ children, dos = false }: { children: ReactNode; dos?: boolean }) {
  return (
    <div
      className="absolute inset-0 [backface-visibility:hidden] [-webkit-backface-visibility:hidden] drop-shadow-[0_25px_35px_rgba(0,0,0,0.6)]"
      style={dos ? { transform: "rotateY(180deg)" } : undefined}
    >
      <div className="carte-forme absolute inset-0 bg-[linear-gradient(135deg,#f7e3a1_0%,#b8862f_30%,#fff1c1_50%,#9c6b1e_75%,#f2d58a_100%)]" />
      <div className="carte-forme absolute inset-[4px] overflow-hidden bg-[#0a1a4a]">
        <ShaderAnimation className="absolute inset-0 h-full opacity-80 mix-blend-screen" speed={0.03} />
        <div className="absolute inset-0 bg-[linear-gradient(160deg,rgba(40,80,200,0.35)_0%,rgba(8,18,60,0.55)_45%,rgba(5,10,35,0.92)_100%)]" />
        <div className="carte-reflet absolute inset-0" />
        <div className="relative h-full w-full text-white">{children}</div>
      </div>
    </div>
  )
}

/* ---------- Face avant : saisie du profil ---------- */

function FaceSaisie({ profil, onChange, erreurs }: Pick<Props, "profil" | "onChange" | "erreurs">) {
  const maj = <K extends keyof Profil>(cle: K, v: Profil[K]) => onChange({ ...profil, [cle]: v })
  const err = (cle: keyof Profil) => erreurs.includes(cle)

  return (
    <div className="flex h-full flex-col px-7 pt-12">
      {/* Note + poste à gauche, silhouette à droite */}
      <div className="flex items-start">
        <div className="flex w-[86px] flex-col items-center gap-1">
          <ChampNombre
            valeur={profil.ova} onChange={(v) => maj("ova", v)} erreur={err("ova")}
            placeholder="--" aria="Note globale"
            className="h-[58px] w-[78px] text-[52px] font-bold leading-none"
          />
          <select
            aria-label="Poste"
            value={profil.poste}
            onChange={(e) => maj("poste", e.target.value as Profil["poste"])}
            className={cn(
              "w-[78px] cursor-pointer appearance-none border-b bg-transparent text-center text-xl font-semibold tracking-wide outline-none",
              err("poste") ? "border-b-2 border-red-400 bg-red-500/20 text-red-200" : "border-amber-200/40 focus:border-amber-300",
              !profil.poste && "text-white/35",
            )}
          >
            <option value="" disabled className="bg-[#0a1a4a]">Poste</option>
            {POSTES.map((p) => (
              <option key={p.code} value={p.code} className="bg-[#0a1a4a] text-white">
                {p.fr} · {p.nom}
              </option>
            ))}
          </select>
          <span className="mt-1 text-[9px] uppercase tracking-[0.2em] text-amber-100/60">Note · Poste</span>
        </div>
        <div className="ml-auto mr-1 flex h-[170px] w-[160px] items-end justify-center">
          <UserRound strokeWidth={0.8} className="h-[150px] w-[150px] text-white/15" />
        </div>
      </div>

      {/* Nom */}
      <input
        aria-label="Nom du joueur"
        value={profil.nom}
        onChange={(e) => maj("nom", e.target.value.slice(0, 22))}
        placeholder="Nom du joueur"
        className="mt-3 border-b border-amber-200/40 bg-transparent pb-1 text-center text-[26px] font-semibold outline-none placeholder:text-white/30 focus:border-amber-300"
      />

      {/* Statistiques de la carte */}
      <div className="mt-4 grid grid-cols-6 gap-1.5">
        {STATS.map((s) => (
          <label key={s.cle} className="flex flex-col items-center">
            <span className="text-[13px] font-semibold tracking-wide text-amber-100/80">{s.label}</span>
            <ChampNombre
              valeur={profil[s.cle]} onChange={(v) => maj(s.cle, v)} erreur={err(s.cle)}
              placeholder="--" aria={s.label} className="h-8 w-full text-[22px] font-bold"
            />
          </label>
        ))}
      </div>

      {/* Profil : âge, potentiel, contrat, pied */}
      <div className="mt-4 grid grid-cols-4 gap-2 border-t border-amber-200/20 pt-3">
        <MiniChamp label="Âge">
          <ChampNombre valeur={profil.age} onChange={(v) => maj("age", v)} erreur={err("age")}
            placeholder="--" aria="Âge" className="h-7 w-full text-lg font-semibold" />
        </MiniChamp>
        <MiniChamp label="Potentiel">
          <ChampNombre valeur={profil.pot} onChange={(v) => maj("pot", v)} erreur={err("pot")}
            placeholder="--" aria="Potentiel" className="h-7 w-full text-lg font-semibold" />
        </MiniChamp>
        <MiniChamp label="Contrat">
          <ChampNombre valeur={profil.fin_contrat} onChange={(v) => maj("fin_contrat", v)} erreur={err("fin_contrat")}
            placeholder="2023" chiffres={4} aria="Fin de contrat" className="h-7 w-full text-lg font-semibold" />
        </MiniChamp>
        <MiniChamp label="Pied">
          <button
            type="button"
            onClick={() => maj("pied", profil.pied === "droit" ? "gauche" : "droit")}
            className="h-7 w-full border-b border-amber-200/40 text-lg font-semibold hover:text-amber-200"
          >
            {profil.pied === "droit" ? "D" : "G"}
          </button>
        </MiniChamp>
      </div>

      {/* Étoiles */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Etoiles label="Réputation" valeur={profil.ir} onChange={(v) => maj("ir", v)} />
        <Etoiles label="Mauvais pied" valeur={profil.wf} onChange={(v) => maj("wf", v)} />
        <Etoiles label="Gestes tech." valeur={profil.sm} onChange={(v) => maj("sm", v)} />
      </div>
    </div>
  )
}

/* ---------- Face arrière : carte remplie + valeur ---------- */

function FaceResultat({ profil, resultat }: { profil: Profil; resultat: Resultat | null }) {
  const poste = libellePoste(profil.poste)
  const initiales = (profil.nom.trim() || "Joueur")
    .split(/\s+/).map((m) => m[0]).join("").slice(0, 2).toUpperCase()

  return (
    <div className="flex h-full flex-col px-7 pt-12">
      <div className="flex items-start">
        <div className="flex w-[86px] flex-col items-center">
          <span className="text-[58px] font-bold leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">{profil.ova}</span>
          <span className="text-xl font-semibold tracking-wide text-amber-100">{poste?.fr}</span>
          <span className="mt-2 h-px w-10 bg-amber-200/50" />
          <span className="mt-2 text-[10px] uppercase tracking-[0.18em] text-amber-100/70">{profil.age} ans</span>
        </div>
        <div className="relative ml-auto mr-1 flex h-[170px] w-[160px] items-end justify-center">
          <UserRound strokeWidth={0.8} className="h-[150px] w-[150px] text-white/20" />
          <span className="absolute bottom-3 right-2 rounded-sm bg-amber-300/90 px-1.5 text-sm font-bold text-[#0a1a4a]">
            {initiales}
          </span>
        </div>
      </div>

      <h2 className="mt-3 truncate border-b border-amber-200/30 pb-1 text-center text-[28px] font-semibold">
        {profil.nom.trim() || "Joueur"}
      </h2>

      <div className="mt-4 grid grid-cols-6 gap-1.5 text-center">
        {STATS.map((s) => (
          <div key={s.cle} className="flex flex-col">
            <span className="text-[13px] font-semibold tracking-wide text-amber-100/80">{s.label}</span>
            <span className="text-[22px] font-bold leading-8">{profil[s.cle]}</span>
          </div>
        ))}
      </div>

      <p className="mt-3 text-center text-[11px] uppercase tracking-[0.14em] text-white/60">
        {poste?.nom} · Pot. {Math.max(+profil.pot, +profil.ova)} · {profil.pied === "droit" ? "Droitier" : "Gaucher"}
        {profil.fin_contrat && ` · ${profil.fin_contrat}`}
      </p>

      {/* Valeur prédite en bas de la carte */}
      <div className="mx-auto mt-4 flex w-[230px] flex-col items-center rounded-md border border-amber-300/50 bg-[linear-gradient(180deg,rgba(247,227,161,0.18),rgba(156,107,30,0.12))] px-3 py-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-100/80">Valeur estimée</span>
        {resultat ? (
          <span className="texte-or text-[30px] font-bold leading-9">{formaterValeur(resultat.valeur)}</span>
        ) : (
          <span className="flex h-9 items-center gap-2 text-sm text-white/70">
            <Loader2 className="h-4 w-4 animate-spin" /> Calcul…
          </span>
        )}
      </div>
    </div>
  )
}

/* ---------- Petits composants de saisie ---------- */

function ChampNombre({ valeur, onChange, erreur, placeholder, aria, className, chiffres = 2 }: {
  valeur: string; onChange: (v: string) => void; erreur: boolean
  placeholder: string; aria: string; className?: string; chiffres?: number
}) {
  return (
    <input
      aria-label={aria}
      inputMode="numeric"
      value={valeur}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, chiffres))}
      className={cn(
        "border-b bg-transparent text-center outline-none placeholder:text-white/30",
        erreur ? "border-b-2 border-red-400 bg-red-500/20 text-red-200 placeholder:text-red-200/60" : "border-amber-200/40 focus:border-amber-300",
        className,
      )}
    />
  )
}

function MiniChamp({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col items-center">
      <span className="text-[9px] uppercase tracking-[0.15em] text-amber-100/60">{label}</span>
      {children}
    </label>
  )
}

function Etoiles({ label, valeur, onChange }: { label: string; valeur: number; onChange: (v: number) => void }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-[9px] uppercase tracking-[0.15em] text-amber-100/60">{label}</span>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${label} : ${n} étoile${n > 1 ? "s" : ""}`}
            onClick={() => onChange(n)} className="p-[1px]">
            <Star className={cn("h-3 w-3", n <= valeur ? "fill-amber-300 text-amber-300" : "text-white/30")} />
          </button>
        ))}
      </div>
    </div>
  )
}
