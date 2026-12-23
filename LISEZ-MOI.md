# Atlas OSINT

Deux fichiers HTML autonomes pour consulter OSINT Framework. Le catalogue est embarqué dans chaque fichier. Aucun compte, serveur ou gestionnaire de paquets n’est nécessaire.

## Utiliser le site ou le fichier

Sur [atlas-osint-fr.vercel.app](https://atlas-osint-fr.vercel.app/), **Partager** donne le lien de l’accueil, le [fichier HTML autonome](https://atlas-osint-fr.vercel.app/telecharger/Atlas-OSINT.html) et le dépôt GitHub. La recherche et les données personnelles ne figurent pas dans le lien. La page en ligne nécessite une première connexion à Vercel. Pour une utilisation sans réseau, conserve le fichier téléchargé.

Le site et le fichier téléchargé ont des espaces de stockage distincts. Utilise l’export et la restauration pour passer de l’un à l’autre.

## Démarrer

1. Si tu as téléchargé le projet en ZIP, décompresse l’archive, puis ouvre **dist/Atlas-OSINT.html** dans ton navigateur. Tu peux aussi garder seulement ce fichier, dans un emplacement fixe.
2. Clique sur une rubrique pour descendre dans l’arbre. Clique sur un thème ou au centre pour afficher la liste. Sur petit écran, déplie les groupes.
3. Cherche « Common Crawl » ou « géolocalisation ». La recherche tient compte de la vue et des filtres actifs. Reviens à la carte d’ensemble pour chercher partout.
4. Ouvre une fiche. L’étoile l’ajoute à tes favoris. Ta note est enregistrée pendant la saisie.
5. Avec **Ajouter**, choisis une rubrique et ajoute tes propres sites. Tu peux ensuite les modifier ou les retirer dans **Mes ajouts**.

**⌘ K** sur Mac, **Ctrl K** sur PC ou **/** placent le curseur dans la recherche. **Échap** ferme la fiche, efface la recherche ou remonte d’un niveau. Les boutons en bas à gauche règlent le zoom de la carte. Après un agrandissement, fais glisser le fond pour te déplacer.

Pour retrouver le graphisme en anglais du site de Justin Nordine, ouvre **dist/OSINT-Framework.html**. La version classique intègre le catalogue et D3. Les fonctions communautaires de vote, de signalement et de suivi des clics ont été enlevées. Elle est indépendante des données personnelles d’Atlas.

## Conserver tes données

Les notes, favoris et ajouts d’Atlas résident dans le stockage local du navigateur. Les deux fichiers HTML restent inchangés. Le stockage des pages locales dépend du navigateur, du profil et du chemin du fichier. Évite la navigation privée pour conserver ta bibliothèque.

- Après tes premières modifications, passe par **Données** puis **Exporter mes données**. Garde le JSON dans un emplacement privé. Il est en clair.
- Avant de déplacer ou renommer le HTML, de changer de machine ou d’effacer les données du navigateur, refais un export.
- Sur la nouvelle installation, choisis **Données** puis **Restaurer un fichier**. Vérifie les compteurs avant de confirmer. La restauration remplace les données personnelles courantes. Une sauvegarde incompatible est refusée.
- Si le bandeau « Stockage indisponible » apparaît, exporte tes données avant de fermer la page.
- **Extraire le catalogue JSON** produit une copie des références d’origine, sans tes données personnelles. Ce fichier est distinct de la sauvegarde.

## Périmètre

La copie correspond à la [révision 08720d5b du 23 octobre 2026](https://github.com/lockfale/OSINT-Framework/tree/08720d5b594cb7513d7ec81f8e70c400375a85fc) du [projet OSINT Framework](https://osintframework.com/).

- Les 1 171 fiches d’origine sont réparties dans 33 rubriques. Atlas les rassemble sous six thèmes de navigation. Les libellés de rubrique sont en français. Les noms et les descriptions des services conservent leur texte d’origine.
- Le répertoire regroupe les adresses identiques. Il reste 1 111 entrées distinctes, dont 1 110 adresses HTTP ou HTTPS. Une entrée JavaScript est désactivée. Les notes et les favoris d’un même lien sont partagés entre les rubriques.
- Consultation, filtrage et annotations se font sur la machine. Les fichiers autonomes ne chargent aucune ressource distante au démarrage. Ouvrir un site externe nécessite sa propre connexion. Tu quittes alors l’environnement local. Les services tiers appliquent leurs propres règles.
- L’archive contient le répertoire et ses métadonnées. Elle ne contient pas les sites ou logiciels référencés. Les prix et la disponibilité viennent du catalogue et peuvent avoir changé. Les liens externes n’ont pas été testés un par un.
- Cette version est un instantané. Aucune synchronisation automatique n’est activée.

## Modifier le projet

| Chemin | Contenu |
| --- | --- |
| `dist/` | Deux versions autonomes prêtes à ouvrir |
| `original/public/` | Fichiers publics du site tels que récupérés, dont `arf.json` et D3 |
| `original/LICENSE` et `third_party/d3/LICENSE` | Mentions et licences de Justin Nordine et de Mike Bostock |
| `revision.json` | Révision source et identifiants Git des fichiers originaux |
| `src/rubriques.json` et `src/fr.json` | Thèmes, rubriques et traductions |
| `src/catalogue.js` | Index, recherche, validation des adresses et sauvegardes |
| `src/interface.js`, `liste.js`, `fiches.js` et `actions.js` | Carte, répertoire, notes, interactions |
| `src/index.html`, `src/icones.json` et `src/*.css` | Structure, icônes et styles |
| `build.py` et `tests/` | Reconstruction et tests hors ligne |

Le sous-dossier `original/` est une copie de référence des fichiers publics avec leur licence et leur README. Son index d’origine conserve les requêtes vers le serveur du projet. Pour un usage personnel hors ligne, utilise les versions de `dist/`. Le serveur distant, les comptes et les données de la communauté ne sont pas inclus.

Pour reconstruire après une modification, lance ces commandes depuis le dossier qui contient ce guide. Python 3.9 ou plus récent suffit pour la construction. Node.js 20 ou plus récent sert aux tests et à l’assemblage du site.

```sh
python3 build.py
node --test tests/*.test.js
node scripts/site.mjs
```

Le script recalcule les empreintes des scripts intégrés. Modifie les sources dans `src/` puis reconstruis les HTML. Une modification directe du JavaScript dans un HTML compilé invaliderait sa politique de sécurité. Les tests comparent les fichiers d’origine à la révision indiquée et contrôlent les données, la recherche, la restauration et les fonctions d’interface avec des objets simulés. Ils ne mesurent pas la mise en page dans un navigateur.

## Crédits

OSINT Framework, Copyright (c) 2017 Justin Nordine, licence MIT dans `original/LICENSE`. D3 v7.9.0, Copyright 2010–2023 Mike Bostock, licence ISC dans `third_party/d3/LICENSE`. Atlas est une adaptation personnelle indépendante.
