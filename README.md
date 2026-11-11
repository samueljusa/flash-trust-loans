# Flash Trust Loans

CAHIER DES CHARGES

Projet : FLASH PRET

1. Nom du projet

Flash Pret.

2. Le problème à résoudre

Flash Pret est une plateforme de microcrédit en ligne destinée aux personnes qui rencontrent des difficultés financières et qui ont besoin d'argent pour faire face aux dépenses et aux imprévus de la vie quotidienne.

La plateforme permet aux utilisateurs d'emprunter directement de l'argent auprès de Flash Pret, avec un système de confiance évolutif, des intérêts et des frais clairement définis ainsi que des possibilités de remboursement flexibles.

Le lancement est initialement prévu en République démocratique du Congo.

3. Les utilisateurs

- Les personnes souhaitant emprunter de l'argent.
- Les clients ayant déjà obtenu un prêt.
- Les administrateurs chargés de gérer les prêts.
- Les responsables de la vérification d'identité et de la sécurité.

4. Les fonctionnalités

Fonction 1 : Inscription et connexion
Création de comptes personnels sécurisés.

Fonction 2 : Vérification d'identité
Vérification des documents officiels, notamment la carte d'identité et le passeport, accompagnée d'un selfie et d'une vérification automatique de correspondance.

Fonction 3 : Système de confiance
Chaque utilisateur possède un niveau de confiance qui évolue en fonction de son historique de remboursement.

Fonction 4 : Montants de prêt progressifs
Les nouveaux utilisateurs commencent avec un montant limité. Les remboursements effectués correctement permettent d'accéder progressivement à des montants plus importants.

Barème indicatif :

- Niveau 1 : 5 $
- Niveau 2 : 10 $
- Niveau 3 : 20 $
- Niveau 4 : 50 $
- Niveau 5 : 100 $
- Niveau 6 : 200 $

Fonction 5 : Demande de prêt
L'utilisateur choisit un montant autorisé et soumet sa demande. Flash Pret peut accepter ou refuser cette demande après vérification.

Fonction 6 : Calcul des intérêts et des frais
Calcul automatique des intérêts en pourcentage, convertis en montants, et des éventuels frais de dossier ou de transaction.

Fonction 7 : Remboursement flexible
L'utilisateur peut rembourser progressivement ou régler la totalité de son prêt avant la date limite.

Fonction 8 : Gestion des échéances
Chaque prêt possède une durée et une date limite de remboursement.

Fonction 9 : Gestion des retards
Suivi automatique des retards et application des éventuels frais ou intérêts de retard selon les conditions contractuelles et la réglementation applicable.

Fonction 10 : Paiements Mobile Money
Décaissement des prêts et remboursement des clients par Mobile Money grâce à une API de paiement.

Fonction 11 : Notifications
Notifications concernant les demandes, les validations, les remboursements et les échéances.

Fonction 12 : Sécurité et protection antifraude
Détection des comptes multiples, des fausses identités, des activités suspectes et des tentatives d'accès non autorisées.

Fonction 13 : Tableau de bord administrateur
Gestion des clients, vérification des identités, validation des prêts, suivi des remboursements, gestion des intérêts et consultation des statistiques.

5. Les pages

- Page d'accueil.
- Page d'inscription.
- Page de connexion.
- Page de vérification d'identité.
- Tableau de bord utilisateur.
- Page de demande de prêt.
- Page des conditions et du calcul du prêt.
- Page de remboursement.
- Historique des transactions.
- Page du niveau de confiance.
- Tableau de bord administrateur.
- Page de gestion des prêts.

6. Les informations à conserver

- Nom et prénom.
- Adresse e-mail.
- Numéro de téléphone.
- Documents d'identité et résultat de vérification.
- Photographie du selfie.
- Montant emprunté.
- Pourcentage et montant des intérêts.
- Frais appliqués.
- Montant total à rembourser.
- Date d'emprunt et date d'échéance.
- Historique des remboursements.
- Retards éventuels.
- Niveau et historique de confiance.
- Historique des transactions Mobile Money.

7. Ce que l'application ne fait pas

- Elle ne propose pas de prêts provenant de particuliers externes.
- Elle ne permet pas aux utilisateurs de déposer de l'argent pour le prêter à d'autres utilisateurs.
- Elle ne propose pas de fonctionnalités bancaires sans rapport avec les prêts.
- Elle ne permet pas d'emprunter sans respecter les conditions de vérification et d'éligibilité.

8. Comment savoir que c'est réussi ?

- Un utilisateur peut créer son compte.
- Il peut vérifier son identité.
- Il peut demander un prêt.
- L'administrateur peut accepter ou refuser une demande.
- L'utilisateur reçoit son argent sur Mobile Money.
- Il peut rembourser progressivement ou intégralement.
- Le système actualise son niveau de confiance.
- Les montants accessibles évoluent selon son historique.
- L'administrateur peut suivre les prêts et les remboursements.
- Le système protège les informations personnelles et détecte les activités suspectes.

9. Zone de lancement

République démocratique du Congo (RDC).

10. Modèle économique

Flash Pret pSystème de calcul des intérêts

Le taux d'intérêt de référence de Flash Pret est fixé à 25 % du capital emprunté.

Fonctionnement :

- Calcul automatique de 25 % du montant emprunté.
- Affichage du montant exact des intérêts en dollars.
- Affichage du capital emprunté.
- Affichage des éventuels frais supplémentaires.
- Affichage du montant total à rembourser avant confirmation du prêt.
- Possibilité pour l'administrateur de consulter les intérêts générés par chaque prêt.

Exemple : pour un emprunt de 50 $, les intérêts sont de 12,50 $, soit un total de 62,50 $ hors frais supplémentaires.

Le taux devra rester configurable dans l'administration et son application sera soumise à la validation réglementaire préalable.rête directement ses propres fonds aux utilisateurs et génère des revenus grâce aux intérêts et aux frais autorisés liés aux prêts. Je vais utiliser mon propre base de données sur Supabase.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e9c67f89-6d5a-4d5c-9920-a608ffaaad30).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
