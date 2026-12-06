# Refonte Desumaths — décembre 2026

Branche : `refonte-decembre-2026`. La fusion et la publication restent soumises à la recette et à la validation finale.

## Référence et périmètre

La reprise utilise le commit `3153e01f905a39ae2406f1a2b6070688bf743e82` comme référence immuable du dépôt. Son inventaire réel comporte **216 HTML suivis**, et non un nombre repris des anciens rapports. Les ZIP historiques mentionnés dans le README n'ont pas été réaudités pendant cette reprise.

Les fichiers HTML historiques, les générateurs, les PDF et les feuilles de correction de `renderer/` sont conservés. Deux ressources communes sont ajoutées dans `renderer/components/refonte/`. La transformation intervient dans l'export ; elle ne réécrit pas les expressions mathématiques des sources.

La présentation réutilise `StylesIndex.css`, `StylesLegacy.css` et les feuilles d'Équations produits : `Styleexos-desumaths.css` et `Styleexos-r14.css`. La rédaction historique reste protégée par les tests existants, notamment l'empreinte du corrigé R14. Le document R14 indique encore une recette visuelle humaine attendue ; cette refonte n'en déduit aucune validation humaine préalable.

## Réalisation P0 à P6

| Phase | Réalisation et preuve |
| --- | --- |
| P0 | Inventaire des HTML suivis, routes, identifiants, scripts, ressources et empreintes ; arbre Git et commit dans le manifeste. |
| P1 | Classification selon les éléments réels : 152 exercices historiques, un prototype de tableau, quatre pages `dm-layout`, neuf pages R14, une prévisualisation S0, trois laboratoires, deux ateliers LaTeX, 43 menus et l'accueil. |
| P2 | Moteur sans dépendance ajoutée : éditions lexicales ciblées, simulation sans écriture, idempotence, restauration exacte et exceptions isolées. |
| P3 | Échantillon de chaque structure, graines 7919 et 15838, Chromium réel, mobile 390 px et ordinateur 1280 px. |
| P4 | Export complet puis contrôles par page, solutions, corrections, redémarrage, rendu MathJax, liens et trois apparences. Les captures conservent les thèmes cahier, clair et sombre. |
| P5 | Traitement des variantes, des chargements asynchrones, des ressources compilées et des anciens liens PDF ; exceptions historiques signalées séparément. |
| P6 | CI sans publication, artefacts de recette, manifeste final par page, procédure de restauration et PR à examiner avant toute fusion. |

Les phases P3 et P4 ne sont réussies que lorsque leur exécution CI s'achève avec les preuves correspondantes. Les captures automatiques ne valent pas inspection visuelle ni validation pédagogique.

## Commandes et artefacts

```text
npm run check
npm run refonte:dry-run
npm run build:web
npm run check:web
```

La simulation écrit uniquement son JSON sur la sortie standard. L'export Web assemble la nouvelle présentation dans `dist/web`.

Pour la qualification complète, le workflow `.github/workflows/refonte-checks.yml` installe les mêmes distributions épinglées que la chaîne existante : PDFLaTeX à la révision `f80f84659c9476e41ef7212f6d753e10f6bd4af5` et TikZJax à `20412fc9324a80416063fa9c9d2924df60179baa`. Une simple construction locale sans cette étape ne qualifie pas les moteurs de compilation.

Les artefacts `refonte-<SHA>` conservent pendant 30 jours :

- le site assemblé dans `dist/web` ;
- la migration isolée, avant installation des moteurs, dans `dist/refonte-ci` ;
- les rapports par scénario, captures mobile/ordinateur et preuves PDF/TikZ ;
- `artifacts/refonte/page-manifest.json`, qui rapproche chaque page des tests effectivement exécutés ;
- les audits d'empreintes et la provenance des distributions.

Le manifeste distingue les contrôles automatiques réussis, les échecs, les exceptions et les contrôles non exécutés. `automaticAcceptance` reste faux et `summary.conforming` reste zéro : la recette finale appartient à l'humain.

## Préservation et corrections techniques

Le moteur conserve les scripts de génération et les corps des corrections. Ses modifications de chargement sont explicites et réversibles : retrait du polyfill en échec, chargement ordonné de MathJax 2 et des dépendances de l'ancien atelier, remplacement de l'image décorative distante par une ressource déjà présente.

Les styles historiques intégrés acceptés sont comparés exactement à ceux examinés ; une nouvelle variante inconnue devient une exception. Il n'y a pas de remplacement global des antislashs ou des retours à la ligne.

Les 11 alias déclarés dans `scripts/refonte/asset-aliases.json` rétablissent les URL PDF déjà utilisées par quatre menus. Chaque alias est une copie de mêmes octets, vérifiée par SHA-256. Les fichiers d'origine et les libellés des menus sont conservés ; aucune correction Unicode globale ni renommage du patrimoine n'est appliqué.

Le cache des moteurs ne restaure plus un dossier contenant des HTML susceptibles d'écraser les pages refondues. Un audit compare l'export au manifeste après restauration du cache.

L'adaptation TikZJax concerne uniquement le nettoyage du moteur : `pagehide` remplace le gestionnaire `unload` refusé par Chromium. Les pages conservées par le navigateur gardent leur moteur. La distribution conserve sa licence, une notice de modification et les empreintes avant/après ; les sources TeX et les algorithmes de dessin ne sont pas modifiés.

## Exceptions historiques conservées

1. `1ST/Pourcentages/Tableau et pourcentage/Tableauxpourcentage.html` est un prototype incomplet. Son script utilise des contrôles absents et des libellés provisoires de cellules. La page affiche cet état ; les contenus ne sont pas remplacés par des mathématiques inventées. Elle n'est pas déclarée conforme.
2. `2nde/Factorisation/Facteur Commun Latex/latex_javascript.html` conserve un document historique utilisant notamment TikZ et PSTricks. La compilation du modèle compatible Web dans l'atelier principal ne qualifie pas ce document complet. La page le signale et donne accès à l'atelier principal.
3. Trois tests d'intégration TeX Live natif sont ignorés sur le runner dépourvu de TeX Live. Ils restent distincts des vérifications réelles du PDFLaTeX Web et des figures TikZJax.

Ces réserves ne sont ni effacées du manifeste ni transformées en validations implicites. Les lots indépendants restent vérifiables.

## Restauration

La restauration produit toujours un **nouveau dossier** et refuse une destination existante, un conflit d'empreinte ou une modification inattendue de l'artefact :

```text
node scripts/refonte.cjs --write --out dist/refonte-revue
node scripts/refonte.cjs --restore dist/refonte-revue --out dist/refonte-restauree
```

Chaque fichier restauré est comparé aux octets des sources du commit indiqué dans le manifeste. Les alias et métadonnées générés ne remplacent pas les originaux. Utiliser la copie pure `dist/refonte-ci` pour cette restauration : l'installation ultérieure des moteurs remplace volontairement deux ressources PDFLaTeX dans le site assemblé et n'entre pas dans ce retour arrière.

Pour retrouver l'application antérieure complète, utiliser le commit de référence dans un clone ou une copie de travail isolée. Aucun reset, aucune fusion, aucun déploiement et aucune écriture de `main` ne sont nécessaires à la recette de cette PR.
