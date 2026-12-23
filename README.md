# Atlas OSINT

Atlas OSINT est un répertoire de sources ouvertes à consulter hors ligne. Il reprend le catalogue d’[OSINT Framework](https://osintframework.com/) dans une interface en français, avec une carte, une recherche et des fiches que tu peux annoter.

**[Télécharger le projet en ZIP](https://github.com/log371/atlas-osint/archive/refs/heads/main.zip)** · [Guide d’utilisation](LISEZ-MOI.md) · [Sources de l’interface](src/)

## Ouvrir Atlas

1. Décompresse le ZIP et ouvre [`dist/Atlas-OSINT.html`](dist/Atlas-OSINT.html) dans ton navigateur. Ce fichier suffit à lui seul.
2. Depuis la carte, cherche `OpenStreetMap` ou `archives`. Utilise **⌘ K** sur Mac ou **Ctrl K** sur PC pour revenir à la recherche.
3. Ouvre une fiche pour ajouter une note ou une étoile. Tu peux aussi compléter le répertoire avec tes propres liens.

La consultation du catalogue fonctionne sans serveur, sans compte et sans connexion. Quand tu ouvres un site référencé, le navigateur se connecte à ce site.

La variante [`dist/OSINT-Framework.html`](dist/OSINT-Framework.html) reprend l’interface classique en anglais. Les deux versions embarquent le même catalogue.

## Ce qui reste sur ta machine

Atlas conserve les notes, favoris et ajouts dans le stockage local du navigateur. Avant de changer de navigateur ou de déplacer le fichier, utilise **Données → Exporter mes données**. Garde le JSON privé, car il contient tes annotations en clair.

## Catalogue et provenance

Les **1 171 fiches** se répartissent en 33 rubriques et six thèmes. La liste regroupe les doublons pour afficher 1 111 entrées distinctes. Les descriptions des services restent dans leur langue d’origine.

Le catalogue est un instantané du [23 octobre 2026](https://github.com/lockfale/OSINT-Framework/tree/08720d5b594cb7513d7ec81f8e70c400375a85fc). La disponibilité et les tarifs des services peuvent évoluer. Atlas ne les vérifie pas en direct.

## Reconstruire et tester

La construction utilise Python 3.9 ou plus récent. Les tests demandent Node.js 20 ou plus récent. Lance ces commandes à la racine du dépôt sans installer de dépendances.

```sh
python3 build.py
node --test tests/*.test.js
```

Modifie l’interface dans [`src/`](src/), puis reconstruis les deux pages. Le script recalcule les empreintes des scripts intégrés. Les tests vérifient notamment la fidélité au catalogue, la recherche, la navigation et la restauration des données.

## Crédits

Atlas OSINT est une adaptation indépendante d’OSINT Framework par [log371](https://github.com/log371). Les licences ci-dessous concernent chacune le composant indiqué.

- [OSINT Framework](https://github.com/lockfale/OSINT-Framework) de Justin Nordine, [licence MIT](original/LICENSE). Les fichiers d’origine sont identifiés dans [`revision.json`](revision.json).
- [D3](https://d3js.org/) de Mike Bostock, [licence ISC](third_party/d3/LICENSE), pour la variante classique.
