module.exports = {
  apps: [
    {
      name: "govt-frontend",
      script: ".output/server/index.mjs",
      interpreter: "node",
      cwd: "/root/govt-prep/govt-frontend-code",
      env: {
        PORT: 5005,
        NODE_ENV: "production",
        // Public address used in /sitemap.xml and /robots.txt.
        SITE_URL: "https://testopy.com",
        // Pages are rendered on the server and then taken over in the browser;
        // dates ("today", "12 Dec 2026") must come out the same in both, so
        // the server uses the visitors' time zone.
        TZ: "Asia/Kolkata",
      },
    },
  ],
};
