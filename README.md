# Project Cockpit

React frontend using Inertia.js and Tailwind CSS. 
See `resources/js/app.jsx` for the main entry point.

## First setup

```bash
ddev start
ddev composer install
ddev artisan key:generate
ddev artisan migrate --seed
```


## Frontend Building

```bash
npm install
npm run dev
```

or for production:

```bash
npm run build
```

Our gitlab pipeline will automatically build the assets for production and place them in the `public` directory.

## Dummy Login

https://assesment-project-cockpit.ddev.site/login
Username: admin@example.com
Password: password
