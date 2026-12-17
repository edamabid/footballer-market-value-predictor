# Prédiction de la valeur marchande des footballeurs (FIFA 21)

Le notebook `Projet_FIFA21_Prediction_Valeur.ipynb` contient l'analyse complète : nettoyage des données, exploration et modélisation.
L'application web permet ensuite d'estimer la valeur d'un joueur à partir de sa carte.

## Application web

On remplit le profil d'un joueur sur une carte vierge, la carte tourne en 3D, puis la valeur marchande estimée s'affiche au-dessus de la carte et en bas de celle-ci.

## Lancer l'application

Double-cliquer sur `lancer.bat`, ou lancer les deux serveurs à la main :

```bash
# 1. API (Python), depuis backend/
pip install fastapi uvicorn xgboost pandas scikit-learn
python entrainer_modele.py        # crée modele/ (une seule fois)
python -m uvicorn api:app --port 8000

# 2. Interface (React), depuis frontend/
npm install
npm run dev                        # http://localhost:5173
```

## Structure

| Dossier | Contenu |
|---|---|
| `Projet_FIFA21_Prediction_Valeur.ipynb` | Notebook : nettoyage, analyse et modèles |
| `data/fifa21 raw data v2.csv` | Jeu de données brut FIFA 21 |
| `data/fifa21_nettoye.csv` | Jeu de données nettoyé (créé par le notebook) |
| `backend/entrainer_modele.py` | Entraîne un XGBoost sur `fifa21_nettoye.csv` (sortie du notebook), avec les variables saisies sur la carte |
| `backend/api.py` | API FastAPI : `POST /api/predire`, `GET /api/info` |
| `frontend/src/components/ui/shader-animation.tsx` | Composant shader (Three.js) utilisé comme fond animé de la carte |
| `frontend/src/components/carte-joueur.tsx` | Carte 3D : face de saisie, face résultat, inclinaison et reflet |
| `frontend/src/App.tsx` | Déroulement : saisie → rotation → affichage animé de la valeur |

## Le modèle

Le notebook utilise 58 variables, dont 34 statistiques détaillées qu'on ne peut pas demander sur une carte.
Le modèle de l'application est entraîné avec la même méthode (cible `log(1 + Value)`, XGBoost) sur :
poste, âge, note globale, potentiel, les 6 notes de la carte (VIT, TIR, PAS, DRI, DÉF, PHY),
réputation internationale, mauvais pied, gestes techniques, pied préféré et fin de contrat.

Sur le jeu de test (20 %), il obtient un R² (log) de 0,999 et une erreur moyenne (MAPE) de 2,4 %.
La fourchette affichée correspond à ± cette erreur moyenne.
