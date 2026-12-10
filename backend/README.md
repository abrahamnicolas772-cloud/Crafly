# CustomifyPro API

## Développement local

```bash
npm.cmd install
npm.cmd run dev
```

Le mode local peut utiliser PGlite. La commande `npm.cmd run build` compile l’API et `npm.cmd start` lance la version compilée.

## Production

La production requiert une base PostgreSQL persistante, une URL HTTPS pour `APP_URL`, `PUBLIC_URL` et `PUBLIC_BASE_URL`, et des origines HTTPS explicites dans `CORS_ORIGINS`. Configure aussi `JWT_SECRET`, `CREDENTIALS_ENCRYPTION_KEY`, `STORAGE_DRIVER=cloudinary` avec les clés Cloudinary, ainsi que `RESEND_API_KEY` et `EMAIL_FROM` pour les courriels de réinitialisation.

Définis `ADMIN_EMAILS` avec exactement deux adresses réelles séparées par une virgule. Crée ensuite les deux comptes dans la base avec le rôle `admin` et un mot de passe haché; l’inscription publique est bloquée pour ces adresses afin d’éviter qu’un tiers les réserve. Un compte admin dont l’adresse n’est pas dans cette liste sera refusé en production.

`APP_URL` doit correspondre au site public. `PUBLIC_URL` et `PUBLIC_BASE_URL` doivent correspondre à l’URL publique réelle de cette API. Le serveur applique le schéma SQL au démarrage et chiffre les identifiants d’intégration existants.

Les clés des applications Shopify, TikTok Shop et Walmart ne sont nécessaires que pour activer leurs intégrations OAuth respectives. Les clés de paiement restent à configurer après le choix d’un fournisseur.
