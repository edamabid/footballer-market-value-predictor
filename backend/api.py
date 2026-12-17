"""API de prédiction de la valeur marchande.

Lancer : uvicorn api:app --reload --port 8000   (depuis le dossier backend)
"""

import json
from pathlib import Path
from typing import Literal

import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from xgboost import XGBRegressor

ICI = Path(__file__).resolve().parent
META = json.loads((ICI / "modele" / "meta.json").read_text(encoding="utf-8"))
MODELE = XGBRegressor()
MODELE.load_model(ICI / "modele" / "xgb_valeur.json")

Poste = Literal["GK", "CB", "LB", "RB", "LWB", "RWB", "CDM", "CM", "CAM",
                "LM", "RM", "LW", "RW", "CF", "ST"]


class Profil(BaseModel):
    poste: Poste
    age: int = Field(ge=16, le=45)
    ova: int = Field(ge=40, le=99)
    pot: int = Field(ge=40, le=99)
    pac: int = Field(ge=1, le=99)
    sho: int = Field(ge=1, le=99)
    pas: int = Field(ge=1, le=99)
    dri: int = Field(ge=1, le=99)
    defe: int = Field(ge=1, le=99, alias="def")
    phy: int = Field(ge=1, le=99)
    ir: int = Field(default=1, ge=1, le=5)
    wf: int = Field(default=3, ge=1, le=5)
    sm: int = Field(default=2, ge=1, le=5)
    pied: Literal["droit", "gauche"] = "droit"
    fin_contrat: int = Field(default=2023, ge=2020, le=2030)


app = FastAPI(title="Valeur marchande FIFA 21")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/api/info")
def info():
    return {"r2_test": META["r2_test"], "mape_test": META["mape_test"], "nb_joueurs": META["nb_joueurs"]}


@app.post("/api/predire")
def predire(p: Profil):
    pot = max(p.pot, p.ova)  # le potentiel ne peut pas être inférieur à la note
    ligne = {
        "Age": p.age, "OVA": p.ova, "POT": pot,
        "PAC": p.pac, "SHO": p.sho, "PAS": p.pas, "DRI": p.dri, "DEF": p.defe, "PHY": p.phy,
        "IR": p.ir, "W/F": p.wf, "SM": p.sm,
        "Pied_gauche": int(p.pied == "gauche"),
        "Annees_restantes_contrat": max(p.fin_contrat - META["annee_ref"], 0),
        "Potentiel_restant": pot - p.ova,
    }
    for poste in META["postes"]:
        ligne[f"Poste_{poste}"] = int(p.poste == poste)
    X = pd.DataFrame([ligne])[META["features"]]
    valeur = float(np.expm1(MODELE.predict(X)[0]))
    marge = META["mape_test"] / 100
    return {
        "valeur": round(valeur, -3),
        "min": round(valeur * (1 - marge), -3),
        "max": round(valeur * (1 + marge), -3),
    }
