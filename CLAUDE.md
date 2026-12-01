# Notes pour Claude Code

<!-- deploiement:auto -->
## Déploiement — à lire avant de mettre en ligne (mis à jour le 01/12/2026)

- **Hébergeur : Cloudflare Workers** (assets statiques), worker `neuraweb-ecommerce`, compte Cloudflare san3neb@gmail.com.
- URL : https://neuraweb-ecommerce.san3neb.workers.dev (lien utilisé dans le portfolio neuraweb.fr).
- **Déployer depuis la CLI** : `npm run build && npx wrangler deploy` (config `wrangler.jsonc`, dossier publié `dist/`, routes SPA gérées par `not_found_handling`, pas de `_redirects`).
- Le dépôt GitHub `KushiTdm/ecommerce-vstatic` sert d'**historique seulement** : un `git push` ne déploie rien.
- Ancien hébergement : Netlify (`neuraweb-ecommerce.netlify.app`, autre compte Netlify, plus mis à jour depuis le 01/12/2026).
- Sécurité des dépendances : `CHECK_ONLY=1 ONLY='<dossier>' ./fix-vulnerabilites.sh` depuis `Projets Dev/` (seuils dans `scripts/security-floors.cjs`, failles de la veille Supabase).
