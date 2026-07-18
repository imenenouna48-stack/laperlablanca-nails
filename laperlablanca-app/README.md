# La Perla Blanca Nails — backend réel

Ce dossier contient le vrai backend de votre site : base de données, fidélité automatique,
numéro de commande, notification email et espace admin avec changement de statut.
Tout fonctionne gratuitement (Supabase + Vercel + Resend, tiers gratuits).

## Ce qui est déjà construit dans ce dossier

- **Base de données complète** (`supabase/schema.sql`) : clientes, commandes, mesures,
  photos, avis, codes promo, historique de statut.
- **Fidélité automatique côté serveur** (`lib/loyalty.ts`) : la réduction est calculée
  et enregistrée dans la vraie base de données, plus dans le navigateur de la cliente.
- **API de commande** (`app/api/orders/route.ts`) : reçoit une commande, crée ou retrouve
  la fiche cliente, calcule le prix et la réduction, génère le numéro `PN-0001`, enregistre
  tout, et vous envoie un email de notification.
- **Espace admin protégé par mot de passe** (`app/admin`) avec tableau des commandes,
  recherche par nom/téléphone, filtre par statut, et changement de statut en un clic
  (qui met aussi à jour l'historique pour le futur suivi côté cliente).

## Ce qui reste à construire (prochaine étape, sur demande)

Je n'ai pas voulu tout livrer d'un coup sans que vous puissiez valider que la base
fonctionne. Une fois que ce socle est en ligne et testé, on ajoute :
- la fiche cliente complète (mesures, photos, historique détaillé)
- "réutiliser mes mesures précédentes"
- la page de suivi de commande pour la cliente
- les avis clients (formulaire + affichage sur le site)
- la gestion des codes promo depuis l'admin (créer/désactiver)
- le tableau de statistiques (modèles les plus demandés, clientes les plus fidèles)
- le branchement du site actuel (le fichier HTML) sur cette API, pour qu'il envoie
  vraiment les commandes ici au lieu de les garder dans le navigateur

## Déploiement — étape par étape

### 1. Créer le projet Supabase (gratuit)
1. Allez sur [supabase.com](https://supabase.com) → *New project*.
2. Une fois créé, ouvrez **SQL Editor** → *New query*, collez le contenu de
   `supabase/schema.sql`, cliquez sur *Run*.
3. Allez dans **Storage** → *New bucket* → nommez-le `photos`, cochez *Public bucket*
   (c'est là que seront stockées les photos de mesures et d'inspiration).
4. Allez dans **Project settings > API** : copiez `Project URL`, `anon public key`,
   et `service_role key` (gardez cette dernière secrète, ne la mettez jamais dans le
   code visible du navigateur).

### 2. Créer le compte email gratuit (Resend)
1. Allez sur [resend.com](https://resend.com) → créez un compte gratuit.
2. Récupérez votre clé API (`re_...`).

### 3. Configurer le projet
1. Copiez `.env.example` en `.env.local`.
2. Remplissez les valeurs récupérées aux étapes 1 et 2.
3. Choisissez un `ADMIN_PASSWORD` solide — c'est le mot de passe de votre espace admin.

### 4. Tester en local (optionnel, nécessite Node.js installé)
```
npm install
npm run dev
```
Ouvrez `http://localhost:3000/admin` pour tester la connexion admin.

### 5. Mettre en ligne gratuitement avec Vercel
1. Créez un compte sur [vercel.com](https://vercel.com) (gratuit).
2. Poussez ce dossier sur un dépôt GitHub (ou utilisez `vercel` en ligne de commande
   directement depuis ce dossier).
3. Sur Vercel, *Import project*, sélectionnez le dépôt.
4. Dans les réglages du projet Vercel, ajoutez les mêmes variables que dans `.env.local`.
5. Déployez. Votre site est en ligne, avec une vraie base de données derrière.

## Une question à trancher avant la suite

Le mot de passe admin actuel est simple (un seul mot de passe partagé). Si votre équipe
grandit et que plusieurs personnes doivent se connecter avec des accès différents,
on passera à un vrai système de comptes (Supabase Auth, toujours gratuit) — dites-le-moi
si c'est déjà un besoin.
