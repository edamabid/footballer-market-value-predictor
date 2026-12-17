"""Entraîne le modèle utilisé par l'application web.

Même démarche que le notebook (cible log(1 + Value), XGBoost), mais avec
uniquement les variables que l'utilisateur saisit sur la carte.
Le modèle est sauvegardé dans modele/ (format JSON d'XGBoost + métadonnées).

Usage : python entrainer_modele.py [chemin/vers/fifa21_nettoye.csv]
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_percentage_error, r2_score
from sklearn.model_selection import train_test_split
from xgboost import XGBRegressor

ICI = Path(__file__).resolve().parent
CSV = Path(sys.argv[1]) if len(sys.argv) > 1 else ICI.parent / "data" / "fifa21_nettoye.csv"
SORTIE = ICI / "modele"
SEED = 42
ANNEE_REF = 2020

POSTES = ["GK", "CB", "LB", "RB", "LWB", "RWB", "CDM", "CM", "CAM",
          "LM", "RM", "LW", "RW", "CF", "ST"]
NUMERIQUES = ["Age", "OVA", "POT", "PAC", "SHO", "PAS", "DRI", "DEF", "PHY",
              "IR", "W/F", "SM", "Pied_gauche", "Annees_restantes_contrat",
              "Potentiel_restant"]
FEATURES = NUMERIQUES + [f"Poste_{p}" for p in POSTES]


def preparer(df: pd.DataFrame) -> pd.DataFrame:
    """Construit les variables du modèle (même logique que l'API)."""
    X = pd.DataFrame(index=df.index)
    for col in ["Age", "OVA", "POT", "PAC", "SHO", "PAS", "DRI", "DEF", "PHY", "IR", "W/F", "SM"]:
        X[col] = df[col]
    X["Pied_gauche"] = (df["Preferred Foot"] == "Left").astype(int)
    X["Annees_restantes_contrat"] = (df["Contrat_fin"] - ANNEE_REF).clip(lower=0).fillna(0)
    X["Potentiel_restant"] = df["POT"] - df["OVA"]
    for p in POSTES:
        X[f"Poste_{p}"] = (df["Best Position"] == p).astype(int)
    return X[FEATURES]


def main():
    df = pd.read_csv(CSV, low_memory=False)
    df = df[df["Value"] > 0].reset_index(drop=True)
    X, y = preparer(df), np.log1p(df["Value"])

    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=SEED)
    params = dict(n_estimators=1000, learning_rate=0.05, max_depth=5, min_child_weight=3,
                  subsample=0.8, colsample_bytree=0.7, random_state=SEED, n_jobs=-1)
    modele = XGBRegressor(**params).fit(X_tr, y_tr)

    pred = modele.predict(X_te)
    r2 = r2_score(y_te, pred)
    mape = mean_absolute_percentage_error(np.expm1(y_te), np.expm1(pred)) * 100
    print(f"Test : R² (log) = {r2:.4f} | MAPE = {mape:.1f} %")

    # Modèle final entraîné sur toutes les données
    modele = XGBRegressor(**params).fit(X, y)
    SORTIE.mkdir(exist_ok=True)
    modele.save_model(SORTIE / "xgb_valeur.json")
    meta = {"features": FEATURES, "postes": POSTES, "annee_ref": ANNEE_REF,
            "r2_test": round(float(r2), 4), "mape_test": round(float(mape), 1),
            "nb_joueurs": int(len(df))}
    (SORTIE / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"Modèle sauvegardé dans {SORTIE}")


if __name__ == "__main__":
    main()
