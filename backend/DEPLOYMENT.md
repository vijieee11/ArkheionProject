# Arkheion backend production setup

This guide configures Django for a Linux production host with PostgreSQL, HTTPS,
and a separately hosted frontend. The example values are placeholders. Keep all
secrets in the hosting platform's secret manager/environment configuration; do
not commit a real `.env` file.

## Required environment

Start from `.env.example` and replace the example hostnames, database settings,
private media path, and secret. Generate a secret key in the backend virtual
environment with:

```powershell
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Set the generated value as `DJANGO_SECRET_KEY`. Production settings fail to start
if the secret key, explicit allowed hosts, or required PostgreSQL connection
values are missing. SQLite and wildcard hosts/CORS are rejected in production.

`DJANGO_ALLOWED_HOSTS` contains hostnames only, without `https://` or paths.
`CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` contain complete origins with
the scheme, such as `https://portal.example.org`. Keep CORS restricted to the
frontend origins that actually use the API.

If TLS ends at a reverse proxy, terminate HTTPS there and configure it to replace
the `X-Forwarded-Proto` header. Only then set `DJANGO_TRUST_X_FORWARDED_PROTO=True`.
Do not trust forwarded headers from arbitrary clients. HSTS is enabled for one
year by default in production; enable subdomains or preload only after confirming
that every affected hostname serves HTTPS.

## Install and prepare

Use a supported Python version and install the committed base dependencies:

```powershell
python -m pip install -r requirements.txt
python manage.py check --deploy
python manage.py migrate
python manage.py collectstatic --noinput
```

Keep `MEDIA_ROOT` on persistent private storage with restricted filesystem
permissions. Uploaded OSCA documents must be downloaded through the authenticated
API; do not expose the media directory through a public web-server alias. Set up
encrypted database and media backups, retention, and a restore procedure before
real records are entered.

For OCR/classifier features, install `requirements-ml.txt` as well. A trained
classifier artifact must be installed from an approved, evaluated source and
configured with `ARKHEION_DOCUMENT_CLASSIFIER_PATH`; the simulated classifier is
not for real records.

## Run the application

Do not use Django's `runserver` in production. Run the WSGI application behind a
TLS-terminating reverse proxy, for example:

```sh
gunicorn arkheion_backend.wsgi:application --bind 127.0.0.1:8000 --workers 3 --timeout 120
```

The proxy should serve the built frontend and Django static files, route `/api/`
and `/admin/` to Gunicorn, enforce HTTPS, and avoid any public route to private
uploaded media. The frontend deployment must point its API base URL to the public
HTTPS API origin.

`check --deploy` may report deployment-specific items that Django cannot infer,
such as the real proxy, DNS, firewall, certificate, backup policy, and frontend
origin. Resolve those for the chosen hosting provider before go-live.
