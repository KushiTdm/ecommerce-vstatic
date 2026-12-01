# Notes pour Claude Code

<!-- deploiement:auto -->
## Déploiement — à lire avant de mettre en ligne (mis à jour le 01/12/2026)

- **Hébergeur : Netlify**, site `neuraweb-ecommerce` → https://neuraweb-ecommerce.netlify.app
- Code sur GitHub `KushiTdm/ecommerce-vstatic`, mais **le push ne déploie pas** : vérifié le 01/12/2026, un push sur `main` n'a déclenché aucun build (site non relié au dépôt, ou builds coupés).
- Le site est sur un **compte Netlify différent** de celui du token `NETLIFY_ACCESS_TOKEN_PORTFOLIO` (Neuraweb-V2/project/.env), qui ne voit pas ce site.
- **Déployer depuis la CLI** avec le token du compte propriétaire : `npm run build && NETLIFY_AUTH_TOKEN=<token> npx netlify deploy --prod --dir=dist --site neuraweb-ecommerce`.
- Sécurité des dépendances : `CHECK_ONLY=1 ONLY='<dossier>' ./fix-vulnerabilites.sh` depuis `Projets Dev/` (seuils dans `scripts/security-floors.cjs`, failles de la veille Supabase).
