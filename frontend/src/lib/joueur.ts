export const POSTES = [
  { code: "GK", fr: "G", nom: "Gardien" },
  { code: "CB", fr: "DC", nom: "Défenseur central" },
  { code: "LB", fr: "DG", nom: "Défenseur gauche" },
  { code: "RB", fr: "DD", nom: "Défenseur droit" },
  { code: "LWB", fr: "DLG", nom: "Latéral gauche" },
  { code: "RWB", fr: "DLD", nom: "Latéral droit" },
  { code: "CDM", fr: "MDC", nom: "Milieu défensif" },
  { code: "CM", fr: "MC", nom: "Milieu central" },
  { code: "CAM", fr: "MOC", nom: "Milieu offensif" },
  { code: "LM", fr: "MG", nom: "Milieu gauche" },
  { code: "RM", fr: "MD", nom: "Milieu droit" },
  { code: "LW", fr: "AG", nom: "Ailier gauche" },
  { code: "RW", fr: "AD", nom: "Ailier droit" },
  { code: "CF", fr: "AT", nom: "Attaquant de soutien" },
  { code: "ST", fr: "BU", nom: "Buteur" },
] as const

export type CodePoste = (typeof POSTES)[number]["code"]

export const STATS = [
  { cle: "pac", label: "VIT" },
  { cle: "sho", label: "TIR" },
  { cle: "pas", label: "PAS" },
  { cle: "dri", label: "DRI" },
  { cle: "def", label: "DÉF" },
  { cle: "phy", label: "PHY" },
] as const

export type CleStat = (typeof STATS)[number]["cle"]

export type Profil = {
  nom: string
  poste: CodePoste | ""
  ova: string
  age: string
  pot: string
  fin_contrat: string
  pied: "droit" | "gauche"
  ir: number
  wf: number
  sm: number
} & Record<CleStat, string>

export const PROFIL_VIDE: Profil = {
  nom: "", poste: "", ova: "", age: "", pot: "", fin_contrat: "",
  pied: "droit", ir: 1, wf: 3, sm: 2,
  pac: "", sho: "", pas: "", dri: "", def: "", phy: "",
}

export type Resultat = { valeur: number; min: number; max: number }

const BORNES: Partial<Record<keyof Profil, [number, number]>> = {
  ova: [40, 99], age: [16, 45], pot: [40, 99], fin_contrat: [2020, 2030],
  pac: [1, 99], sho: [1, 99], pas: [1, 99], dri: [1, 99], def: [1, 99], phy: [1, 99],
}

/** Renvoie la liste des champs invalides (vide = profil correct). */
export function verifier(p: Profil): (keyof Profil)[] {
  const erreurs: (keyof Profil)[] = []
  if (!p.poste) erreurs.push("poste")
  for (const [cle, [min, max]] of Object.entries(BORNES) as [keyof Profil, [number, number]][]) {
    if (cle === "fin_contrat" && p.fin_contrat === "") continue // facultatif
    const v = Number(p[cle])
    if (p[cle] === "" || !Number.isInteger(v) || v < min || v > max) erreurs.push(cle)
  }
  return erreurs
}

export function libellePoste(code: CodePoste | "") {
  return POSTES.find((p) => p.code === code)
}

export async function predire(p: Profil): Promise<Resultat> {
  const corps = {
    poste: p.poste,
    age: +p.age, ova: +p.ova, pot: Math.max(+p.pot, +p.ova),
    pac: +p.pac, sho: +p.sho, pas: +p.pas, dri: +p.dri, def: +p.def, phy: +p.phy,
    ir: p.ir, wf: p.wf, sm: p.sm, pied: p.pied,
    fin_contrat: p.fin_contrat ? +p.fin_contrat : 2023,
  }
  const rep = await fetch("/api/predire", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corps),
  })
  if (!rep.ok) throw new Error(`Erreur du serveur (${rep.status})`)
  return rep.json()
}

/** 175 133 000 → « 175,1 M€ » ; 763 000 → « 763 K€ » */
export function formaterValeur(v: number) {
  if (v >= 1_000_000) {
    return `${(v / 1_000_000).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M€`
  }
  return `${Math.round(v / 1_000).toLocaleString("fr-FR")} K€`
}
