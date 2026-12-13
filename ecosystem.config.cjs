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
      },
    },
  ],
};
