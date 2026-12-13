# Deployment — Hostinger VPS

No Docker. Pull the repo onto the VPS, build there with npm (overriding the default Cloudflare Nitro preset to `node-server`), run the output under PM2, front it with Nginx.

**VPS state:** Ubuntu, Nginx, Node, PM2, and Certbot already installed. IP `89.116.20.193`.

Replace `testopy.com` and `<PORT>` everywhere below with the actual domain and port for this project.

---

## 1. DNS

Point the domain to the VPS:

| Type | Name | Value |
|------|------|-------|
| A | @ | `89.116.20.193` |
| A | www | `89.116.20.193` |

Propagation takes a few minutes to a few hours.

---

## 2. Clone the repo

```bash
git clone <your-repo-url> ~/govt-frontend
cd ~/govt-frontend
```

On subsequent deployments just pull:

```bash
cd ~/govt-frontend
git pull
```

---

## 3. Create `.env` with production values

`.env` is gitignored, so it must be created manually on the VPS:

```bash
cat > ~/govt-frontend/.env <<'EOF'
VITE_API_BASE_URL=http://89.116.20.193:5000/api
EOF
```

`VITE_API_BASE_URL` is inlined at build time — it must be correct **before** running `npm run build`. If the backend later gets a domain of its own, update this value and rebuild.

---

## 4. Install dependencies & build

The default Nitro preset is Cloudflare Workers. Override it to `node-server` so Nitro emits a standalone Node.js HTTP server instead of a Cloudflare Worker bundle.

```bash
cd ~/govt-frontend
npm install
NITRO_PRESET=node-server npm run build
```

The output lands in `.output/`:

```
.output/
  server/
    index.mjs      ← the Node.js server entry
  public/          ← static assets served by the SSR server
```

---

## 5. Create the PM2 ecosystem file

`package.json` has `"type": "module"`, so the ecosystem file must use the `.cjs` extension so PM2 treats it as CommonJS. Set `<PORT>` to the port you want this app to run on:

```bash
cat > ~/govt-frontend/ecosystem.config.cjs <<'EOF'
module.exports = {
  apps: [
    {
      name: "govt-frontend",
      script: ".output/server/index.mjs",
      interpreter: "node",
      cwd: "/root/govt-frontend",
      env: {
        PORT: <PORT>,
        NODE_ENV: "production",
        SITE_URL: "https://testopy.com",
      },
    },
  ],
};
EOF
```

---

## 6. Start with PM2

```bash
cd ~/govt-frontend
pm2 start ecosystem.config.cjs
pm2 save
```

Enable PM2 auto-start on reboot (run once per VPS):

```bash
pm2 startup
# execute the command it prints, then:
pm2 save
```

Verify the app is running:

```bash
curl -I http://localhost:<PORT>
# expect: HTTP/1.1 200 OK
```

---

## 7. Nginx site config

```bash
sudo tee /etc/nginx/sites-available/testopy.com > /dev/null <<'EOF'
server {
    listen 80;
    server_name testopy.com www.testopy.com;

    location / {
        proxy_pass http://localhost:5005;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/testopy.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

At this point `http://testopy.com` should load the app (once DNS has propagated).

---

## 8. SSL via Let's Encrypt

```bash
sudo certbot --nginx -d testopy.com -d www.testopy.com
```

Certbot rewrites the site file to add the `listen 443 ssl` block and an HTTP → HTTPS redirect, and sets up auto-renewal via a systemd timer (`sudo systemctl status certbot.timer` to confirm).

---

## 9. One address for search engines (SEO)

Pages declare `https://testopy.com/...` as their canonical address, so every
other way of reaching the site should redirect there permanently. Otherwise
`www.testopy.com` and the bare IP are crawled as duplicate copies.

1. In `/etc/nginx/sites-available/testopy.com` (after Certbot has run), change
   the 443 block's `server_name` to `testopy.com` only, and add above it:

```nginx
# www → apex, on HTTPS (same certificate: it covers both names)
server {
    listen 443 ssl;
    server_name www.testopy.com;
    ssl_certificate /etc/letsencrypt/live/testopy.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/testopy.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    return 301 https://testopy.com$request_uri;
}

# Anything on port 80, www or not → https://testopy.com
server {
    listen 80;
    server_name testopy.com www.testopy.com;
    return 301 https://testopy.com$request_uri;
}

# Requests by IP or an unknown host name: close the connection
server {
    listen 80 default_server;
    server_name _;
    return 444;
}
```

   Remove the 80 block Certbot generated for these names, since the one above
   replaces it.

2. `sudo nginx -t && sudo systemctl reload nginx`, then check:

```bash
curl -sI http://www.testopy.com/exams | grep -i location    # https://testopy.com/exams
curl -sI https://www.testopy.com/exams | grep -i location   # https://testopy.com/exams
curl -sI http://89.116.20.193/ | head -1                    # no response (444)
```

3. In Google Search Console add `testopy.com` as a **Domain** property, submit
   `https://testopy.com/sitemap.xml`, then use URL Inspection on one exam page
   and one article to confirm Google sees the title and content. Do the same
   in Bing Webmaster Tools (it can import from Search Console).

The API (`api.testopy.com`) returns JSON only, so it needs nothing here.

---

## Redeploying after changes

```bash
cd ~/govt-frontend
git pull
npm install
NITRO_PRESET=node-server npm run build
pm2 restart govt-frontend
```

After a change to `ecosystem.config.cjs` (its `env`, e.g. `TZ` or `SITE_URL`),
restart from the file instead, or PM2 keeps the old values:

```bash
pm2 restart ecosystem.config.cjs --update-env
```

---

## Notes

- **Cloudflare preset vs node-server**: The default build (`npm run build` without `NITRO_PRESET`) targets Cloudflare Workers and produces an incompatible bundle. Always set `NITRO_PRESET=node-server` on the VPS. You can also export it for the session (`export NITRO_PRESET=node-server`) to avoid repeating it.
- **`VITE_API_BASE_URL` must be set before building** — Vite bakes it into the client bundle at build time. If the backend URL ever changes, update `.env` and rebuild.
- **`TZ=Asia/Kolkata`** (PM2 env): pages are rendered on the server and then taken over in the browser; dates such as "today" must come out the same in both, so the server uses the visitors' time zone.
- **`SITE_URL`** (PM2 env, read at runtime): the public address used in `/sitemap.xml` and `/robots.txt`. Without it, they use the address the visitor came in on, which could be `www.testopy.com`. Submit `https://testopy.com/sitemap.xml` in Google Search Console after deploying.
- **Static assets**: Nitro's `node-server` serves `.output/public/` directly — no separate static file location needed in Nginx.
- **PM2 `interpreter: "node"`**: Runs the `.mjs` output with the system Node binary directly.
- **`.cjs` ecosystem file**: Required because `package.json` sets `"type": "module"` — a `.js` file would be treated as ESM and break PM2's require-based loader.
