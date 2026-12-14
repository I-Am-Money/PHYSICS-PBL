# Dial It In: Water Balloon Launcher Modification

Physics PBL project by Sahas Konreddy.

A single-page website that covers the modification rubric (goal, inspiration, labeled blueprint, test procedure, kinematics/forces/energy/momentum, lofi functional model) and the stretch-point plan: a playable water balloon accuracy game with an error budget analysis.

## Play it

Open `index.html` in a browser, or turn on GitHub Pages for this repo (Settings → Pages → Deploy from branch → `main` / root) and use the link it gives you.

## Files

- `index.html`: the built website (open this)
- `css/site.css`: styles
- `js/physics.js`: launch physics, error budget, lab data
- `js/game.js`: the browser game (levels, planets, random errors, shot feedback, spread table)
- `js/site.js`: interactive sections (blueprint, lofi model, error budget charts)
- `src/index.template.html` + `tools/`: source page and the scripts that draw the blueprint and build `index.html` (`python3 tools/build.py`)
- `STRETCH TYPED.docx`: typed copy of the signed stretch-point plan
- `water-balloon-launcher.html`: earlier lab page

## Physics model

Launch speed from stretch energy, v0 = x·√(k/m) with k = 59 N/m and m = 0.25 kg, then projectile motion with no air drag and no pouch mass. Range R = (k/m)x² sin 2θ / g. Error budget: δR from pullback = 2R·δx/x, δR from angle = 2R·cot 2θ·δθ, combined as root-sum-square.
