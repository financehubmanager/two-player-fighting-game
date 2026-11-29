# SIM-JUDGE REPORT — best-two-player-fighting-game-20261129-1200

- Model proxy: gemini-3.5-flash (gemini; BUKAN juri asli z-ai/glm-5.3-flash — sinyal RELATIF, bukan prediksi rank)
- NEW: /home/hatch/workspace/makefun/fighting-game-r2
- OLD: /tmp/fight-old
- Panggilan gemini: 2 (max 8/run) | token total: 9896
- Panel win rate NEW: 1.00 (1.0/1 duel)

## Verdict: WORTH SUBMIT

new beats old and wins a majority of the panel; submit, then keep the reasons below for the next round

## Duel

### NEW vs OLD

- call order NEW-first: winner NEW margin +2, deciding criterion #2; reason: Entry A demonstrates slightly better combat depth and move interaction in its captured screenshots.
  - k1: tie — Both showcase complete functional rounds with health bars and victory screens.
  - k2: A — Entry A captures clearer projectile spacing and combat interactions.
  - k3: A — Entry A displays slightly stronger visual feedback during attack impacts.
  - k4: tie — Both share identical original character silhouettes and stage artwork.
  - k5: tie — Outlines reveal matching modular source code organization.
- call order OLD-first: winner NEW margin +1, deciding criterion #2; reason: Entry B edges ahead on gameplay depth (Criterion 2), demonstrating clearer projectile counterplay and jump timing in screenshots alongside expanded move handling.
  - k1: tie — Both entries feature a fully playable two-player fighting game with complete matches, HUDs, and win screens.
  - k2: B — Entry B shows clearer spacing and jump-over counterplay against grounded projectiles in its screenshots.
  - k3: tie — Both entries display crisp hit sparks, block bubbles, and combo hit counters.
  - k4: tie — Both entries share identical, highly original visual styles and character silhouettes.
  - k5: B — Entry B has an expanded move and shot codebase with clear modular structure.
- **hasil duel: NEW (avg margin +1.5)**

## Framing yang direplikasi (RULES.txt kit, dossier-view/v1)

- Contact sheet: cover di atas muat 768x480, sisanya sebaris di bawah di sel kecil (140px), tidak pernah diperbesar; satu JPEG per entry.
- Outline: outline.txt bila ada, else teks dossier.json dipotong ~3.500 karakter, else daftar file + deklarasi pertama.
- Duel: tanpa seri, margin 1-5, 2 panggilan (dua urutan), skor = rata-rata; kriteria pertama yang berbeda memutuskan kecuali kriteria berikut berbeda jauh lebih besar.

## Batasan jujur

- Model proxy (gemini) seleranya BERBEDA dari juri asli (GLM-5.3-flash). Sim mengukur 'apakah revisi mengalahkan versi lama / referensi DI MATA MODEL INI', bukan rank asli.
- 4 anchor house tidak diketahui (screenshot/dossier mereka tidak tersedia), jadi tidak ada kalibrasi win rate absolut.
- Dinamika playoff/Swiss (Thankful: 3 game Swiss tidak cukup masuk playoff) tidak bisa disimulasikan dari duel.
- 1-2 duel per pasangan = sampel kecil; ulangi panel bila hasilnya split/imbang sebelum mengambil keputusan submit.