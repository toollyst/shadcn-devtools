# Releasing

Pushing a tag like `v0.1.0` publishes to npm. `.github/workflows/release.yml` runs all checks first, then publishes and makes a GitHub release.

## Before the first release

Do these once, in this order.

1. **Settle the name.** If it is not `shadcn-devtools`, change it in these places:

   | File | What |
   |---|---|
   | `package.json` | `name` |
   | `examples/vite/package.json`, `examples/next/package.json` | The dependency on it |
   | `examples/vite/vite.config.ts`, `examples/next/next.config.ts` | The import |
   | `README.md`, `CONTRIBUTING.md` | `npm install` and the imports |

   Then run `pnpm install` and `pnpm check:package`. The names in `src/` (`/__shadcn-devtools`, the cache folder) are internal and can stay.

2. **Allow publishing.** Remove `"private": true` from `package.json`. It is there so that nothing is published by accident.
3. **Add the key.** On npmjs.com, make a granular access token that may read and write packages and that works without a one-time password. In the GitHub repository, add it under Settings → Secrets and variables → Actions as `NPM_TOKEN`. Never put it in a file.
4. **Remove the note** "Not on npm yet" from `README.md`.
5. Commit, get it onto `main`, and tag the version that is already in `package.json`:

   ```bash
   git tag v0.1.0
   ```

   ```bash
   git push origin v0.1.0
   ```

After the first release, npm can trust the workflow itself: on npmjs.com, open the package's settings, add `release.yml` of this repository as a trusted publisher, then delete the token and the secret, and take `NPM_TOKEN` out of `release.yml`.

## Each release

1. Be on `main`, up to date, with CI green.
2. Raise the version. This also commits and makes the tag:

   ```bash
   npm version minor
   ```

   | Change | Before 1.0 | From 1.0 on |
   |---|---|---|
   | Something that worked needs a change in the app | `minor` | `major` |
   | Something new | `minor` | `minor` |
   | A fix, or new data | `patch` | `patch` |

3. Push both. This publishes:

   ```bash
   git push --follow-tags
   ```

4. Watch the Release workflow, then check that the new version is there:

   ```bash
   npm view shadcn-devtools version
   ```

For a version to try out, use `npm version prerelease --preid beta`. It goes out under the tag `next`, so `npm install shadcn-devtools` does not pick it up.

## If something goes wrong

| What happened | What to do |
|---|---|
| The workflow says that the tag and the version differ | Delete the tag (`git push --delete origin v0.1.0` and `git tag -d v0.1.0`), then start at step 2 |
| The workflow failed before publishing | Fix it. If the fix needs a commit, delete the tag and tag again. If not, run the workflow again |
| A broken version is on npm | Publish a fix. Until then, point `latest` back: `npm dist-tag add shadcn-devtools@<good version> latest`, and mark the bad one: `npm deprecate shadcn-devtools@<bad version> "Broken, use <good version>"` |

A version number can never be used twice on npm, even after it was removed.
