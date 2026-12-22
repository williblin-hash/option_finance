# Option Finance

Quiz de finance de marché pour téléphone : obligations, crédit, swaps, options, volatilité, options de taux et exotiques.

Application web sans dépendance ni compilation. Elle fonctionne hors ligne et la progression reste sur l'appareil.

## Structure

| Fichier | Rôle |
|---|---|
| `js/questions.js` | Questions de compréhension, avec explications et sources |
| `js/calculs.js` | Exercices chiffrés aléatoires, graphiques et curseurs |
| `js/cas.js` | Cas de desk en plusieurs étapes |
| `js/sources.js` | Bibliographie |
| `js/moteur.js` | Tirage, répétition espacée, progression |
| `verif/` | Contrôle indépendant des calculs |

## Vérifier le contenu

```
node verif/extraire.js > verif/tirages.json
python verif/verif.py
```

Le second script (numpy, scipy) recalcule chaque exercice par une autre méthode et teste numériquement les affirmations qui s'y prêtent. À relancer après toute modification des questions. Après toute mise à jour de l'application, incrémenter `V` dans `sw.js`.

Contenu éducatif uniquement, pas de conseil en investissement.
