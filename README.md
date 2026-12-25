# No Hands

Daily practice in SQL, Python, algorithms, and stats and ML that takes help away until you can write the code alone.
Ten skills in each. Each goes watch, fill, order, alone. A skill counts only after you write it alone again on a later day.

- `content.js` the SQL lessons, `content-py.js`, `content-algo.js` and `content-ml.js` the ones in Python (the ML ones use no libraries). `core.js` practice data, SQL checking, schedule, streak. `app.js` the screens. `art.js` the drawings.
- SQL runs in the browser on SQLite (sql.js, MIT licence in `vendor/`). Queries you type run in `sqlworker.js`, which is stopped after 8 seconds. Answers are checked on the data you see and again on data you don't.
- Python runs in the browser on Pyodide 0.29.5 (Python 3.13, `vendor/py/`, MPL 2.0, source at https://github.com/pyodide/pyodide). About 12 MB, loaded only when you open any ride except SQL.
  `py.js` page side, `pyworker.js` the worker, `pyload.js` starts it, `pyrunner.js` runs code, checks it and records each step.
  Code stops after 200,000 steps, or after 8 seconds.
- `npm test` runs every answer in all four tracks and checks the schedule.
- After changing any file the app loads, run `npm run make`. It rebuilds `py-made.js` and gives the installed app a new version, which is how phones know to update.
- It installs as an app (`manifest.webmanifest`, `icons/`) and works offline (`sw.js`). Python downloads in full the first time the installed app opens.
- Progress stays on each device unless someone signs in. There's a button on the home screen to erase it.
- Sign-in is optional (`account.js`): Google sign-in and one small Firestore document per person, merged by `merge()` in `core.js`. `config.js` holds the Firebase project, or `null` to turn sign-in off. `firestore.rules` keeps each person's data private, so publish it again after changing it. `privacy.html` says what is saved, so keep it true.
- `vendor/firebase.js` is firebase 13.5.1 from npm, bundled with esbuild (Apache 2.0).
- Test sign-in with no real accounts (needs Java): `npx firebase-tools emulators:exec --project demo-nohands "node checks/accounts.cjs"`
- Vercel runs `npm test` before every release, so a push that fails a test never goes live.
- `checks/` drives the app in a real browser with Playwright, for example `node checks/offline.cjs`. Run them from this folder.
- Fonts are Lexend and JetBrains Mono (SIL Open Font License, in `fonts/`).
- To look at it locally: `python3 -m http.server`, then open http://localhost:8000
