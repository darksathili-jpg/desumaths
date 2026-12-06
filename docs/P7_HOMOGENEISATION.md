# P7 — application pédagogique commune

La PR #2 n’est pas acceptée pour publication. Cette phase reprend le moteur réversible sur refonte-decembre-2026 ; aucune fusion ni publication n’est autorisée avant recette finale.

## Référence obligatoire

https://darksathili-jpg.github.io/desumaths/2nde/Equations/Equationsdegre1/Equationsdegre1.html

Le contrat est identifié dans le HTML et les CSS originaux de cette page : en-tête et navigation, fil d’Ariane et titre, feuille numérotée « À toi de jouer », « Vérifier ma réponse » avec une saisie et un retour réels lorsque c’est possible, « Comprendre la méthode », bouton de nouvel exercice et retours. La colonne des aides reste à droite sur ordinateur, puis sous l’énoncé sur mobile. Les tableaux et figures disposent de toute la largeur ; leurs aides suivent, sans supprimer les objets graphiques.

Les styles de la référence et les variables de StylesIndex sont réutilisés. p7.css normalise les anciennes enveloppes ; pedagogy.js déplace les nœuds historiques réels vers les emplacements communs. Le contenu mathématique n’est ni sérialisé ni réécrit, et les écouteurs/canvas sont conservés. Un observateur partagé et une capture synchrone avant typesetPromise conservent les sources TeX courantes avant composition MathJax ; un résultat vide ne réutilise jamais l’attendu précédent. Les anciennes enveloppes restent cachées pour compatibilité. Les boutons partagés ouvrent et referment réellement les blocs, tout en laissant les gestionnaires historiques s’exécuter ; leur état aria-expanded suit l’affichage. Les instructions et conseils présents dans la feuille sont conservés. Les titres manifestement copiés (« Diagramme de Venn » hors de cette activité, par exemple) sont corrigés par règles de famille dans l’interface ; le titre original, le motif et le titre candidat restent consignés dans l’audit. Les sources historiques ne sont pas modifiées. La graisse des titres est explicitement commune, y compris quand une page charge encore Bootstrap.

La page pilote garde son validateur exact existant. Le runtime partagé efface les enregistrements MathJax v3 avant qu’une relance en place remplace le DOM ; cela évite qu’une ancienne expression composée survive au nouvel exercice. Le témoin source reçoit cette même préparation de composition dans le harnais de comparaison, sans changer ses expressions générées. Un contrôle séparé relance le candidat avec son seul gestionnaire de production, vérifie la réponse courante et la remise à zéro de la saisie.

## Audit et besoins de validation

node scripts/p7/audit.cjs produit un inventaire de tous les HTML suivis, avec neuf critères source observables, score structurel, niveau, famille graphique et besoin mathématique. Ce score ne présume pas la conformité du candidat : celle-ci est mesurée dans Chromium après construction réelle de l’interface.

Le catalogue mutualisé distingue :
- rationnels exacts ;
- ensembles finis de rationnels ;
- équivalence polynomiale en x ;
- coordonnées ordonnées rationnelles ;
- unions d’intervalles à bornes rationnelles ;
- équation du premier degré, moteur exact natif ;
- comparaison raisonnée au corrigé pour les autres réponses.

Les cinq nouveaux validateurs partagent l’arithmétique BigInt rationnelle du pilote. Aucun eval, calcul flottant approché ou comparaison de quelques valeurs aléatoires. Le parseur est borné en longueur, opérations, profondeur et degré. La forme développée ou factorisée demandée est contrôlée séparément : une expression équivalente dans une autre forme produit un message de poursuite, sans validation complète.

L’attendu est lu dans une unique expression explicite du résultat historique, via les sources TeX de MathJax ou le texte non composé. Les dérivations, numéros de questions, réponses multiples ambiguës, radicaux, logarithmes, primitives générales et valeurs approchées ne sont pas interprétés arbitrairement. Dans ces cas le formulaire est caché et seule la comparaison au corrigé est proposée. Le statut réel est inscrit par scénario. Le validateur relit le résultat courant à chaque soumission et se réinitialise au nouvel exercice.

Cette comparaison vérifie l’équivalence au corrigé conservé, pas la validité pédagogique indépendante de ce corrigé. Les primitives, démonstrations, lectures de tableaux et productions graphiques restent une comparaison sur cahier tant qu’un vérificateur de leur famille n’est pas qualifié. Aucun bouton ne prétend les valider automatiquement.

## Apparences et vidéoprojection

Cahier, Clair et Sombre sont conservés et persistants. Les mathématiques historiques colorées restent sur fond clair dans les trois apparences. Le réglage Vidéoprojection est indépendant, persistant et accessible au clavier : texte agrandi, feuille sans lignage, contraste des commandes et largeur adaptés. Les canvas sont agrandis à 180 % de leur largeur intrinsèque dans une région défilante accessible au clavier ; leurs pixels sources restent inchangés. Les tests mesurent le contraste des titres, libellés, aides et boutons, la taille du texte et l’absence de débordement à deux largeurs, dans les trois apparences.

Les mesures et captures n’attestent pas le rendu optique d’un projecteur physique, ni une conformité accessibilité exhaustive.

## Preuves reproductibles

Le workflow refonte-checks conserve les tests historiques, la restauration exacte, les comparaisons de contenus source/candidat à graines identiques, les moteurs PDF/TikZ réels et les trois apparences. Il ajoute :
- capture en lecture seule de la référence publiée et mesures de ses composants ;
- audit structurel initial de tous les HTML ;
- conformité du DOM rendu, disposition mobile/ordinateur, doublons d’identifiants et absence de fausse validation ;
- saisie réellement testée : résultat équivalent, résultat faux, saisie non interprétable ;
- contrôle de la vidéoprojection dans chaque apparence et persistance, captures par famille, mesures conservées et défilement clavier effectif des figures ;
- navigation effective dans le catalogue d’aperçu ;
- planches comparatives de chaque exercice : source + trois apparences, à 390 et 1280 px.

artifacts/refonte/planches/index.html donne accès aux planches et captures complètes. coverage.json énumère chaque route et planche. Les captures des planches HTML se parcourent verticalement au clavier ou à la molette et donnent accès aux images intégrales. Les mesures détaillées sont conservées dans les rapports samples/report.json et batch/report.json ; structural-audit.json contient l’état source. Aucun statut automatique ne vaut recette finale.

## Aperçu avant publication

L’artefact apercu-p7 contient le vrai export complet avec ressources et moteurs assemblés, un catalogue filtrable et un serveur local sans dépendance npm.

1. Télécharger puis extraire entièrement l’artefact.
2. Sous Windows, ouvrir DEMARRER.cmd ; ailleurs, exécuter node scripts/p7/preview.cjs depuis le dossier extrait. Node.js doit être disponible.
3. Ouvrir http://127.0.0.1:8765/dist/web/apercu-p7.html.
4. Parcourir les niveaux, générer des exercices, saisir les réponses prises en charge, afficher les corrections, changer d’apparence et tester Vidéoprojection.
5. Arrêter le serveur avec Ctrl+C.

Il s’agit des routes et moteurs réellement testés, pas de maquettes. MathJax et certaines polices historiques nécessitent Internet. Aucun hébergement public ou déploiement n’est créé.

## Réserves conservées

Les réponses courtes vides ou réduites à un numéro (notamment ChercherN.html) portent un avertissement explicite et orientent vers la méthode historique complète ; aucun résultat n’est fabriqué. Cette réserve pédagogique est enregistrée par page.

Le prototype Tableauxpourcentage.html est incomplet à la source ; aucun exercice ni correction n’est inventé. L’ancien document complet TikZ/PSTricks de l’atelier historique conserve une compilation non qualifiée. Les tests TeX Live natifs peuvent être ignorés si l’outil est absent ; cela est distinct des moteurs Web réellement exécutés.

## Retour arrière

La procédure de docs/REFONTE_DECEMBRE_2026.md reste applicable. La version de migration change explicitement pour P7. Chaque export stocke ses éditions réversibles et les empreintes exactes ; le restaurateur de cette version exige le manifeste correspondant. Les anciens artefacts se restaurent avec leur révision du moteur. Les originaux HTML, scripts pédagogiques et PDF sont conservés dans renderer ; seules les nouvelles ressources partagées changent.

## État des vérifications

Les nombres et liens d’exécution sont consignés dans la description de la PR après achèvement réel des contrôles. Les résultats P0–P6 ne sont pas présentés comme une validation de P7. La recette humaine visuelle et pédagogique reste en attente, sans fusion de main ni publication.
