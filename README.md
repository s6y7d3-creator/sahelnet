# SAHELNET — MVP local

Prototype technique d'un réseau social généraliste destiné aux utilisateurs du Burkina Faso (+226), du Mali (+223) et du Niger (+227).

## Prérequis
- Node.js 20 ou supérieur
- Docker Desktop (pour PostgreSQL) ou une instance PostgreSQL accessible
- Connexion Internet pour télécharger les dépendances lors de la première installation

## Installation sur Windows 10
1. Extraire l'archive dans un dossier simple, par exemple `C:\SAHELNET`.
2. Ouvrir PowerShell dans ce dossier.
3. Copier `.env.example` vers `.env`.
4. Démarrer PostgreSQL : `docker compose up -d`
5. Installer les dépendances : `npm install`
6. Générer Prisma : `npx prisma generate`
7. Créer les tables : `npx prisma migrate dev --name init`
8. (Facultatif) créer un compte de démonstration : `npm run prisma:seed`
9. Démarrer : `npm start`
10. Ouvrir Chrome sur `http://localhost:3000`.

Compte démo après seed : `+22670000000` / `SahelNetDemo2026!`

## Limites importantes
Ceci est un MVP de départ, pas un réseau social prêt pour le grand public. L'OTP SMS réel, la vérification d'identité, les médias et leur stockage, la messagerie temps réel, les groupes fonctionnels, les applications Android/iOS, les notifications, la protection anti-abus avancée, les sauvegardes, le déploiement HTTPS, les tests de charge et l'audit de sécurité restent à réaliser. L'OTP réel n'est pas implémenté. Ne pas exposer ce serveur directement à Internet ni utiliser les secrets de démonstration en production.

Les outils requis par `npm install` et Docker doivent être installés sur l'ordinateur. Le ZIP seul ne lance pas le site automatiquement.