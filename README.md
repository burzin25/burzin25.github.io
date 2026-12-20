# Burzin Wadia portfolio

A small, fast portfolio built with Vite, React and TypeScript. Light theme, no tracking, no backend.

## Pages
- `/` home: results, selected work (filter tabs), how I work, experience, skills, contact
- `/resume/` résumé page with Download PDF, Copy link, Email it and Share (on phones)

## Edit the content
Everything shown on the site lives in `src/data/content.ts`. Project thumbnails are in `src/components/thumbs.tsx`.
The downloadable PDF is `public/Burzin_Wadia_Resume.pdf`; replace the file to update it.

Writing rules used for the content:
- Bullets follow: action verb + goal, method and tools, quantified result.
- Results are shown as percentages. Only items marked Verified in the master résumé are used.
- No phone number, supplier names, budgets or volumes on the public site.

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build to dist/
```

## Deploy (GitHub Pages)
Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it.
In the repository: Settings, Pages, Source: GitHub Actions.
The workflow sets the base path itself: `/` for a `<user>.github.io` repository, `/<repo>/` for any other repository name.
