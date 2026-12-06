# Desumaths — contrat de refonte

Objectif : livraison complète avant le 31 décembre 2026. Travailler sur la branche de refonte, sans publication prématurée. Ne pas attendre de feu vert pour les opérations ordinaires.

## Exécution
1. Inventorier les HTML suivis par Git, leurs routes, ressources, scripts et dépendances. Identifier la source historique et le gabarit Équations produits réellement validé. Ne pas présumer que les chiffres historiques sont actuels.
2. Classer les pages selon leur structure réelle. Préserver les énoncés, expressions LaTeX, générateurs, corrections, identifiants DOM et comportements. Ne pas réécrire les mathématiques pour modifier la présentation.
3. Construire un transformateur déterministe, idempotent, avec simulation sans écriture et journal des exceptions. Préférer CSS partagé et transformations DOM ciblées. Ne pas utiliser de remplacement global des antislashs ou des retours à la ligne.
4. Tester un échantillon de chaque structure, puis migrer par lots. Comparer les contenus à la source, tester les générateurs avec des entrées reproductibles, les liens, les erreurs console et les trois thèmes dans Chromium. Vérifier les captures sur mobile et ordinateur. Les tests de captures ne remplacent pas une inspection visuelle.
5. Produire un manifeste par page avec état, preuves et anomalies. Ne déclarer conforme que ce qui a été testé. Continuer les lots indépendants lorsqu'une exception est bloquée.
6. Préparer une PR avec preuves, procédure de restauration et liste des exceptions. Ne fusionner ni publier avant recette et validation finale.

## Priorités
Aucune fonctionnalité périphérique. Aucune suppression de contenu historique. Aucun rapport sans preuve. Ne solliciter l'utilisateur qu'en cas de blocage réel ou d'ambiguïté pédagogique majeure. Ne pas réactiver les tâches horaires ChatGPT. Réutiliser les outils existants avant d'ajouter des dépendances.
