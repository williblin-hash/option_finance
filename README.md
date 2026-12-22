# Option Finance

Quiz de finance pour téléphone : obligations, crédit, swaps, options, volatilité, exotiques, macro, données pays, histoire, actions, change et régulation.

Application web sans dépendance ni compilation. Elle fonctionne hors ligne et la progression reste sur l'appareil.

## Structure

| Fichier | Rôle |
|---|---|
| `js/questions.js` | Questions de compréhension, avec explications et sources |
| `js/culture.js` | Macro, histoire, culture, actions, change, régulation, pays |
| `js/chiffres.js` | Données du FMI, générées par `verif/donnees.py` |
| `js/donnees.js` | Questions sur les données pays, notations et taux directeurs |
| `js/calculs.js` | Exercices chiffrés aléatoires, graphiques et curseurs |
| `js/cas.js` | Cas de desk en plusieurs étapes |
| `js/sources.js` | Bibliographie |
| `js/moteur.js` | Tirage, répétition espacée, progression |
| `verif/` | Contrôle indépendant des calculs |

## Vérifier le contenu

```
node verif/extraire.js > verif/tirages.json
python verif/verif.py
python verif/faits.py
python verif/croise.py
```

Le second script (numpy, scipy) recalcule chaque exercice par une autre méthode et teste numériquement les affirmations qui s'y prêtent. `faits.py` cherche chaque fait dans la page citée. `croise.py` compare les données du FMI à la Banque mondiale, à Eurostat et à la BRI. À relancer après toute modification des questions. Après toute mise à jour de l'application, incrémenter `V` dans `sw.js`.

Contenu éducatif uniquement, pas de conseil en investissement.

## Mettre à jour les données pays

`python verif/donnees.py` recharge les chiffres du FMI (éditions d'avril et d'octobre). Les notations et les taux directeurs se modifient en tête de `js/donnees.js` et dans le thème `pays` de `js/culture.js`.
