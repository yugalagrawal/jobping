#!/bin/sh
# Publish: commit local edits and push to GitHub. Vercel then deploys https://jobping.yprojects.in automatically.
cd "$(dirname "$0")" || exit 1
git add -A
if git diff --cached --quiet; then echo "Nothing to deploy."; exit 0; fi
git commit -m "${1:-Update Jobping}" && git push origin main && echo "Pushed. Vercel will deploy to https://jobping.yprojects.in in about a minute."
