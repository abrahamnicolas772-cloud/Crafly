# CustomifyPro API

## Développement local

```bash
npm.cmd install
npm.cmd run dev
```

Le mode local peut utiliser PGlite. La commande `npm.cmd run build` compile l’API et `npm.cmd start` lance la version compilée.

## Production

La production requiert une base PostgreSQL persistante, une URL HTTPS pour `APP_URL`, `PUBLIC_URL` et `PUBLIC_BASE_URL`, et des origines HTTPS explicites dans `CORS_ORIGINS`. Configure aussi `JWT_SECRET` et `CREDENTIALS_ENCRYPTION_KEY`. Pour les fichiers, utilise un volume persistant avec `STORAGE_DRIVER=local` et un `UPLOAD_DIR` absolu, ou configure Cloudinary. La récupération du mot de passe par e-mail nécessite `RESEND_API_KEY` et `EMAIL_FROM`.

Définis `ADMIN_EMAILS` avec exactement deux adresses réelles séparées par une virgule. Pour initialiser ou réinitialiser un compte autorisé, configure temporairement un `ADMIN_BOOTSTRAP_TOKEN` aléatoire d’au moins 32 caractères et fournis son lien à l’administrateur (`/setup-admin#<token>`). Le formulaire crée ou réinitialise le compte puis consomme le token une seule fois. L’inscription publique est bloquée pour les adresses administrateur.

`APP_URL` doit correspondre au site public. `PUBLIC_URL` et `PUBLIC_BASE_URL` doivent correspondre à l’URL publique réelle de cette API. Le serveur applique le schéma SQL au démarrage et chiffre les identifiants d’intégration existants.

Les clés des applications Shopify, TikTok Shop et Walmart ne sont nécessaires que pour activer leurs intégrations OAuth respectives. Les clés de paiement restent à configurer après le choix d’un fournisseur.
