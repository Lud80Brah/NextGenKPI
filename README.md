# NextGenKPI

**Solution open source de supervision de données process industrielles (Modbus TCP).**
Projet réalisé dans le cadre du hackathon « Déploiement d'un SI » – UniLaSalle Amiens, I5 FISA 2026-2027.

NextGenKPI permet à un technicien de configurer lui-même les automates et les variables à surveiller,
de visualiser les valeurs en temps réel et d'exporter l'historique en CSV, depuis un simple navigateur
sur le réseau local, sans licence ni logiciel propriétaire.



## Fonctionnalités

- **Configuration** des automates (IP, port, unit ID) et des variables (registre, type, facteur d'échelle, unité, fréquence)
- **Assistant d'adressage** : saisie directe en notation automate (`%MW10`, `%MF20`, `%M5`, `%Q0.1`…) pour Schneider et Siemens (MB_SERVER)
- **Lecture Modbus TCP périodique** : chaque variable est lue à sa propre fréquence, avec gestion des erreurs de connexion
- **Prise en compte à chaud** : un ajout ou une modification est appliqué sans redémarrer le serveur
- **Tableau de bord temps réel** : un graphique par variable, rafraîchi à la fréquence de lecture
- **Historisation** horodatée en base de données
- **Export CSV** sur une plage de dates, compatible Excel
- **Simulateur Modbus** intégré pour les tests et démonstrations sans automate

## Architecture

```
 Navigateur (n'importe quel poste du réseau)
        │ HTTP :80                     │ HTTP :3000 (API REST / JSON)
        ▼                              ▼
 ┌──────────────┐              ┌──────────────────────┐   SQL   ┌───────────┐
 │  frontend    │              │  backend             │ ──────► │    db     │
 │  Nginx       │              │  Node.js + Express   │         │  MariaDB  │
 │  HTML/CSS/JS │              │  node-cron           │         └───────────┘
 │  Bootstrap   │              │  modbus-serial       │
 │  Chart.js    │              └──────────┬───────────┘
 └──────────────┘                         │ Modbus TCP :502
                                          ▼
                         Automates réels  /  simulateur (conteneur)
```

Les 4 services tournent dans des conteneurs Docker, reliés par le réseau `nextgenkpi-net`.

## Technologies

| Couche | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript, Bootstrap 5, Chart.js |
| Backend | Node.js, Express, modbus-serial, node-cron, mariadb, dotenv |
| Base de données | MariaDB 11.4 |
| Déploiement | Docker, Docker Compose, Nginx |
| Versionning | Git, GitHub (branches `main` / `develop` / `feature/*`, Pull Requests) |

## Structure du dépôt

```
nextgenkpi/
├── backend/            API REST + lecture Modbus (Dockerfile)
│   └── src/
│       ├── index.js            point d'entrée
│       ├── db.js               connexion MariaDB
│       ├── routes/             automates, variables, mesures
│       └── services/poller.js  lectures Modbus périodiques
├── frontend/           pages web servies par Nginx
├── database/           scripts SQL d'initialisation (schéma + données de démo)
├── simulateur/         simulateur d'automate Modbus TCP (Dockerfile)
├── docker-compose.yml  orchestration des services
└── .env.example        modèle de configuration
```



## Installation et lancement

### Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (avec WSL 2 sous Windows)
- Git

### Démarrage en 3 commandes

```bash
git clone https://github.com/Lud80Brah/NextGenKPI.git
cd NextGenKPI
cp .env.example .env        # Windows PowerShell : Copy-Item .env.example .env
```

Ouvrir `.env` et définir les mots de passe (`DB_PASSWORD`, `DB_ROOT_PASSWORD`), puis :

```bash
docker compose up -d --build
```

Vérifier que les 4 services tournent (la base doit être `healthy`) :

```bash
docker compose ps
```

L'application est accessible sur **http://localhost**.

### Commandes utiles

| Action | Commande |
|---|---|
| Voir les logs du backend | `docker compose logs -f backend` |
| Arrêter l'application | `docker compose down` |
| Réinitialiser la base (efface les données) | `docker compose down -v` |



## Accès depuis un autre poste du réseau local

1. Sur le PC serveur, relever son adresse IP : `ipconfig` (Windows) ou `ip a` (Linux), ligne **IPv4** de la carte Wi-Fi ou Ethernet.
2. Autoriser les ports 80 et 3000 dans le pare-feu (Windows, PowerShell en administrateur) :
   ```powershell
   New-NetFirewallRule -DisplayName "NextGenKPI" -Direction Inbound -Protocol TCP -LocalPort 80,3000 -Action Allow -Profile Any
   ```
3. Depuis un autre poste du **même réseau** : ouvrir `http://<IP-du-serveur>`.

> **Dépannage** : désactiver tout VPN. Certains réseaux (écoles, entreprises) isolent les appareils entre eux. Utiliser alors un partage de connexion ou un switch dédié.



## Configurer un automate

1. Page **Configuration** → **Automates** : ajouter l'automate (IP, port `502`, unit ID).
2. **Variables** : choisir le constructeur et saisir l'adresse automate. L'assistant remplit les paramètres Modbus.
3. Renseigner le facteur d'échelle, l'unité et la fréquence, puis enregistrer. La variable est lue immédiatement.

| Adresse | Schneider (M221/M241/M340) | Siemens S7-1200/1500 (MB_SERVER, `MB_HOLD_REG` = `%MW0`) |
|---|---|---|
| `%MW10` | holding 10 | holding 5 |
| `%MF20` / `%MD20` | réel, holding 20 | réel, holding 10 |
| `%M5` / `%M10.3` | coil 5 | holding 5, bit 11 |
| `%Q0.1` | – | coil 1 |
| `%I0.0` | – | entrée TOR 0 |

> Pour Siemens, le programme TIA Portal doit contenir le bloc **`MB_SERVER`**.

**Démonstration sans automate** : le service `simulateur` est préconfiguré (automate « Simulateur Modbus », adresse `simulateur`). Il expose une température (registre 0, facteur 0.1) et une pression (registre 1, facteur 0.01).



## API REST

Base : `http://<serveur>:3000/api`

| Méthode | Route | Description |
|---|---|---|
| GET | `/health` | État de l'API et de la base |
| GET / POST | `/automates` | Lister / ajouter un automate |
| PUT / DELETE | `/automates/:id` | Modifier / supprimer un automate |
| GET / POST | `/variables` | Lister / ajouter une variable |
| PUT / DELETE | `/variables/:id` | Modifier / supprimer une variable |
| GET | `/mesures?variable_id=1&limite=100` | Dernières mesures d'une variable |
| GET | `/mesures/export?debut=…&fin=…&variable_id=1` | Export CSV (`variable_id` optionnel) |



## Développement local (sans Docker pour le backend)

```bash
docker compose up -d db            # base seule
cd simulateur && npm install && node simulateur.js
cd backend && npm install && npm run dev
```

Dans `.env`, mettre `DB_HOST=127.0.0.1`. Ouvrir ensuite `frontend/index.html` dans le navigateur.

## Workflow Git

- `main` : version stable, démontrable
- `develop` : intégration des fonctionnalités
- `feature/*`, `fix/*`, `docs/*` : une branche par tâche, fusionnée dans `develop` via Pull Request
- Commits au format *Conventional Commits* (`feat:`, `fix:`, `docs:`, `chore:`)



## Auteur

**Ludwig JACOB** – Équipe **NextGenKPI** – UniLaSalle Amiens, I5 FISA

## Licence

MIT – voir [LICENSE](LICENSE).