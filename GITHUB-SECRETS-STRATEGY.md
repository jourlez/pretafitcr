# GitHub Secrets Strategy - Quick Reference

## 🎯 Key Decision

**All environment variables are managed in GitHub Secrets, not Netlify dashboard.**

---

## 📍 Where Secrets Live

**Location**: https://github.com/elwizard33/pretafitcr/settings/secrets/actions

**Path**: Repository → Settings → Secrets and variables → Actions

---

## ✅ Why This Approach?

1. **Single Source of Truth**: One place for all secrets
2. **Auto-Sync to Netlify**: GitHub integration passes secrets to Netlify builds
3. **Easier Management**: Update once, applies everywhere
4. **Better Audit Trail**: GitHub tracks who changed what
5. **Consistent Values**: No risk of different values in different places

---

## 🔑 Required Secrets

```bash
PUBLIC_SENTRY_DSN      # Client-side error tracking
SENTRY_DSN             # Server-side error tracking
SENTRY_AUTH_TOKEN      # Source map uploads
SENTRY_ORG=pretafit    # Sentry organization
SENTRY_PROJECT=pretafitcr  # Sentry project
```

---

## 🚀 How It Works

1. **Developer pushes code** → Triggers Netlify build
2. **Netlify requests build** → Via GitHub integration
3. **GitHub injects secrets** → Into build environment
4. **Astro validates secrets** → Via `astro:env` schema
5. **Site builds and deploys** → With secrets available

---

## 📝 Quick Actions

### Add a New Secret

1. Go to: https://github.com/elwizard33/pretafitcr/settings/secrets/actions
2. Click "New repository secret"
3. Enter name and value
4. Click "Add secret"
5. Trigger new Netlify deploy

### Update an Existing Secret

1. Go to secrets page
2. Click "Update" on the secret
3. Enter new value
4. Click "Update secret"
5. Trigger new Netlify deploy (or wait for next automatic deploy)

### Test a Secret Change

1. Update secret in GitHub
2. Create test PR: `git commit --allow-empty -m "test: verify secret"`
3. Check Netlify preview deploy
4. Verify functionality works
5. Merge if successful

---

## �� Documentation

- **[GitHub Secrets Guide](docs/github-secrets-guide.md)**: Complete guide with troubleshooting
- **[Deployment Strategy](docs/deployment-strategy.md)**: Netlify deployment setup
- **[Netlify Migration Guide](docs/netlify-migration-guide.md)**: Migration process
- **[Environment Variables Guide](docs/environment-variables-guide.md)**: Astro env system

---

## ⚠️ Important Notes

- ✅ **DO**: Manage all secrets in GitHub
- ✅ **DO**: Test changes in preview deploys first
- ✅ **DO**: Rotate SENTRY_AUTH_TOKEN annually
- ❌ **DON'T**: Add secrets to Netlify dashboard (redundant)
- ❌ **DON'T**: Commit secrets to git (use .env.example instead)
- ❌ **DON'T**: Share secrets in Slack or email

---

## 🆘 Need Help?

- **Access Issues**: Contact @elwizard33
- **Secret Not Working**: See [GitHub Secrets Guide](docs/github-secrets-guide.md) → Troubleshooting
- **Build Failures**: Check Netlify build logs for "undefined" or "missing variable" errors

---

Last Updated: 2025-10-08
