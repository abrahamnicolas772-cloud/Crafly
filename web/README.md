# CustomifyPro Web

## Développement local

Depuis ce dossier :

```bash
npm.cmd install
npm.cmd run dev
```

Le site Next.js démarre sur `http://localhost:3000`. Pour utiliser l’API en local, démarre aussi le serveur depuis `../backend` avec `npm.cmd install` puis `npm.cmd run dev`.

## Configuration de production

Dans Vercel, configure `API_URL` et `NEXT_PUBLIC_API_URL` avec l’URL HTTPS publique réelle de l’API. La seconde variable est intégrée au script du widget au build. Ne mets pas `localhost` en production.

Le widget exige que le domaine de la boutique soit ajouté aux domaines autorisés dans les paramètres du tenant. Il se monte automatiquement depuis le snippet fourni par la console.

La facturation en production n’est pas encore reliée à un fournisseur : la mise en service nécessite le choix du fournisseur de paiement et ses identifiants. Les intégrations Shopify, TikTok Shop et Walmart nécessitent aussi les identifiants de leurs applications partenaires.
