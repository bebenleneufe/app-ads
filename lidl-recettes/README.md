# Semainier Lidl

Générateur de menus pour la semaine. Il produit aussi la liste de courses et une estimation du ticket de caisse, en utilisant uniquement des produits de l'assortiment permanent Lidl. Il est pensé pour perdre du poids en cuisinant vite et pour pas cher.

## Fonctionnalités

### Menus
- **Trois repas et une collation par jour** : le même petit-déjeuner et la même collation toute la semaine (affichés une fois en tête des menus), puis par défaut le même plat au déjeuner et au dîner, cuisiné une fois en double (7 plats par semaine au lieu de 14). On peut aussi choisir deux plats différents ou le dîner seul.
- **Recettes rapides** : 15, 20 (par défaut) ou 30 minutes maximum, ou sans limite. Avec une limite, 6 ingrédients frais maximum (l'huile et les épices ne comptent pas). Chaque plat est vraiment assaisonné (poivre + herbes ou épices, jamais de piment), avec des doses en cuillères. 197 plats (aucun avec de la tomate crue), 28 petits-déjeuners et 27 collations au total, dont 170 plats en 20 minutes ou moins compatibles avec l'objectif par défaut.
- **« J'aime » / « Pas pour moi »** : un plat aimé revient plus souvent, un plat écarté disparaît de toute la semaine et ne revient plus (« Annuler » pendant 6 secondes, réautorisable dans les réglages). L'appli retient environ douze semaines de plats, ainsi que les derniers petits-déjeuners et collations : plus un plat a été servi récemment, plus il est évité.
- **Bouton « Changer »** : remplace un seul repas, ou le petit-déjeuner et la collation de toute la semaine.
- **Mode cuisine** : les ingrédients puis une étape à la fois, en grand, avec un minuteur quand l'étape annonce une durée. Le minuteur continue quand on change d'étape ou qu'on ferme la fenêtre, et reste juste même écran éteint. À la fin, une alarme (bips forts et vibrations) se répète jusqu'à « OK », 3 minutes au plus, et la fenêtre se rouvre. L'écran reste allumé.
- **Quatre onglets** (barre flottante en bas, thème sombre) : Aujourd'hui, Semaine, Courses, Réglages. Le bouton retour du téléphone revient à l'onglet précédent.
- **Aujourd'hui** : le premier plat de la semaine pas encore cuisiné (quel que soit le jour prévu), en grande photo, avec « Cuisiner » toujours sous le pouce ; il passe au suivant dès qu'un plat est coché « Cuisiné ». Dessous, le petit-déjeuner et la collation.
- **Semaine** : les jours en pastilles (point vert quand le jour est cuisiné), un jour affiché à la fois.
- **Plats cuisinés** : « Cuisiné ? » sur chaque plat (coché tout seul en terminant le mode cuisine), « 3 sur 7 » dans le résumé. Un plat cuisiné passe en grisé, le jour reçoit un point vert, et la recette suivante passe au plat d'après, avec « Annuler ». Au passage à la semaine suivante, les restes ne comptent comme mangés que les plats cuisinés (si au moins un est coché).
- **Quantités à la pièce** arrondies au demi supérieur par plat cuisiné (« ½ laitue », « 1 poivron »), dans les recettes comme dans la liste.
- **Photos** : une photo indicative par recette (`images/recettes/<id>.webp`, 480 × 320, environ 18 Ko chacune).
- **Régimes** : tout, sans viande (poisson autorisé), végétarien, avec une option sans porc.

### Perte de poids
- **Besoin calorique** calculé avec la formule de Mifflin-St Jeor, moins 500 kcal (plancher de 1 500 kcal pour un homme, 1 200 pour une femme). Cible par repas : 25 % au petit-déjeuner, 35 % au déjeuner, 35 % au dîner, 5 % pour la collation.
- **Portions ajustées** de 0,9 à 1,5 fois pour que chaque repas atteigne sa cible (sauf produits à la pièce et collations).
- **Protéines** : objectif de 1,6 g par kilo, calculé au-delà d'un IMC de 25 sur le poids correspondant à cet IMC. Affichées par plat et par jour ; les plats riches en protéines sont favorisés.
- **Suivi du poids** : une pesée par jour au plus, courbe, rythme de perte par régression linéaire sur 4 semaines, conseil si la perte est trop rapide (plus d'1 kg par semaine), si elle stagne (moins de 200 g en trois semaines) ou en cas de prise. Chaque pesée met à jour le poids du profil, donc l'objectif calorique.

### Courses
- **Petit prix** : le générateur calcule ce que chaque recette ajoute vraiment au ticket, en tenant compte des paquets déjà ouverts. Environ 42 € la semaine pour 1 personne, 3 repas et une collation par jour (moyenne simulée sur 12 semaines d'affilée, restes compris), avec à peu près 75 plats différents sur 84. Les priorités « Prix et variété » (≈ 44 €, 78 plats) et « Variété » (≈ 45 €, 81 plats) varient encore plus.
- **Liste rangée par rayon** dans l'ordre du parcours habituel d'un magasin Lidl (surgelés en dernier), avec besoin réel et reste de chaque paquet. Un rayon fini se replie tout seul ; le ticket détaillé (totaux, restes, copie de la liste) s'ouvre dans une feuille à part.
- **Mode magasin** : la liste seule, en grand, avec l'écran qui reste allumé (retenu si l'appli est fermée en plein rayon). « Masquer les cochés » fait disparaître les articles déjà pris et les rayons terminés.
- **Mon Lidl** : dans les réglages, les flèches rangent les rayons dans l'ordre de son magasin ; en mode magasin, « Introuvable » écarte un produit des prochains menus (les plats déjà prévus restent, signalés).
- **Restes reportés** : quand on passe à la semaine suivante, les restes d'épicerie, de conserves et de surgelés **cochés** (donc achetés) sont proposés en stock. Avant de préparer la nouvelle semaine, l'appli affiche ces restes estimés : on corrige chaque quantité (ou ✕ « plus rien ») puis on valide. Seuls les restes validés sont déduits des courses suivantes ; le générateur privilégie les plats qui les finissent. « Vérifier les restes » dans les réglages permet de les corriger à tout moment. Dans l'onglet Courses, le bloc « Chez toi » liste les produits pris dans ces restes ; « Plus rien » remet un produit fini dans les courses.
- **Budget** : plafond respecté à la génération, avec « Changer », et quand un réglage renchérit la semaine (un réglage sans effet sur le prix ne remplace jamais de plat).
- **Ajouter un article** à la liste : un produit du catalogue se range dans son rayon avec son prix, un texte libre (« lessive ») va dans « Autres articles ». Un ajout pas encore acheté reste sur la liste de la semaine suivante.
- **Copie** de la liste en texte (pour l'envoyer par message, par exemple).

### Application
- **Installable sur téléphone** et **utilisable hors ligne** (manifeste et service worker).
- Tout est mémorisé dans le navigateur (`localStorage`) : réglages, semaine, cases cochées, préférences, pesées, stock, magasin. Une mise à jour de l'appli ne remplace jamais les plats de la semaine enregistrée.
- « Nouvelle semaine » prépare toujours la semaine du prochain lundi, et demande confirmation si des articles sont cochés.
- Avec un réseau faible, l'appli enregistrée s'ouvre au bout de 3 secondes au plus.

## Lancer l'application

Les modules ES ne se chargent pas depuis `file://`. Il faut donc un petit serveur local :

```bash
cd lidl-recettes
npm start          # équivaut à : python3 -m http.server 8000
```

Ouvre ensuite <http://localhost:8000>. Aucune dépendance à installer.

## Publier et installer sur téléphone

1. Dans les réglages du dépôt GitHub : **Settings → Pages → Build and deployment → Source : GitHub Actions** (à faire une seule fois).
2. Chaque push sur `main` lance les tests puis publie le site (workflow `.github/workflows/pages.yml`). L'appli est alors en ligne à l'adresse `https://<utilisateur>.github.io/<dépôt>/lidl-recettes/`. `app-ads.txt` reste à la racine du site.
3. Sur le téléphone, ouvre cette adresse dans Chrome et touche **« Installer l'appli sur ce téléphone »** en haut de la page (ou menu ⋮ → « Installer l'application »). Choisir « Créer un raccourci » donne un simple lien qui s'ouvre dans Chrome, pas une appli. Sur iPhone : Safari, bouton Partager → « Sur l'écran d'accueil ».
4. Si Chrome affiche « Impossible d'installer cette appli » (fréquent sur Xiaomi), touche **« Télécharger l'appli Android (.apk) »** puis ouvre le fichier téléchargé et autorise l'installation. Cette petite appli (dossier `android/` à la racine du dépôt) affiche le site en plein écran : elle reçoit donc chaque mise à jour du site sans être réinstallée. GitHub la fabrique à chaque publication avec `android/build.sh`. Elle est signée avec la clé `android/semainier.keystore`, versionnée exprès pour qu'une nouvelle version s'installe par-dessus l'ancienne sans perdre les données.

À chaque mise en ligne qui modifie les fichiers, augmente `CACHE_VERSION` dans `sw.js` pour que les téléphones récupèrent la nouvelle version.

## Tests

```bash
cd lidl-recettes
npm test           # node --test, Node 20 ou plus récent
```

Les tests tournent aussi automatiquement sur GitHub à chaque push et pull request (`.github/workflows/tests.yml`).

## Structure

| Fichier | Rôle |
| --- | --- |
| `js/catalog.js` | Produits Lidl : rayon, conditionnement, prix indicatif |
| `js/recipes.js` | Plats, petits-déjeuners et collations, avec les quantités pour une portion |
| `js/meal-structure.js` | Organisation des repas et nombre de portions cuisinées |
| `js/planner.js` | Génération du planning, changement d'un repas, ajustement au budget |
| `js/preferences.js` | Plats aimés, écartés et historique des semaines |
| `js/nutrition-facts.js` | Calories et protéines moyennes de chaque produit |
| `js/nutrition.js` | Besoin journalier, cibles par repas, portions ajustées |
| `js/shopping-list.js` | Regroupement des besoins, stock, arrondi au paquet, totaux |
| `js/stock.js` | Restes reportés d'une semaine à l'autre |
| `js/weight-log.js` | Pesées et analyse de la tendance |
| `js/week.js` | Date de la semaine enregistrée |
| `js/render.js`, `js/render-weight.js` | Affichage (DocumentFragment, aucun `innerHTML`) |
| `js/cook-mode.js`, `js/wake-lock.js` | Mode cuisine, minuteur, écran allumé |
| `js/tabs.js`, `js/undo-toast.js`, `js/leftovers-dialog.js` | Onglets (adresse #semaine, #courses…), bandeau « Annuler », validation des restes |
| `js/app.js` | Contrôleur : état, écouteurs (debounce, nettoyage via `AbortController`) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation sur téléphone et mode hors ligne |

## À propos des prix

Les prix sont **des estimations** basées sur le niveau de prix Lidl France (septembre 2026), hors promotions. Ils varient selon le magasin. Lidl ne publie pas de catalogue alimentaire complet avec les prix en ligne : pour ajuster, modifie le champ `price` dans `js/catalog.js`.

Les calories et protéines sont des valeurs moyennes (table Ciqual) : un repère, pas un avis médical.

Ce projet est un outil personnel, non affilié à Lidl.
