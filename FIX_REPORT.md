# FIX REPORT — EMBER CLASH (best-two-player-fighting-game-20261129-1200)

**Repo:** `/home/hatch/workspace/makefun/fighting-game-r2/` (dari commit `c829be3`)
**Bounty:** Make the best two-player fighting game — $100, R1 cutoff 30 Nov 2026 01:00 WIB.
**Fixer:** subagent independen (sesi fixer, bukan sesi builder/tester).
**Tanggal:** 29 Nov 2026 ~19:30–19:45 WIB.
**Status:** TIGA CACAT DIPERBAIKI + TERVERIFIKASI. JANGAN submit dari sini —
sim-judge, push, bundle, dan submit adalah tugas parent.

**Yang diubah (hanya ini):** `game/src/shots.js`, `game/src/render.js`,
`game/src/main.js`, dan keempat screenshot. Mekanik gameplay TIDAK diubah
(config, world, fighters, input, audio, effects utuh);
`vendor/makefun-game.ts` TIDAK diubah (sha256 tetap
`dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`, sama
dengan manifest kit); tidak ada file yang dibaca dari repo v1
(`~/workspace/makefun/fighting-game/`).

## T-2 (SEDANG) — shot clash terbaca seperti awal ronde

**Cacat (TEST_REPORT.md):** `3-clash.jpg` frame 958, ronde 2, timer 60,
HP 100/100, jarak fighter 370 px, 1 projectile — dua fighter berjauhan di
awal ronde, bolt hanya titik kecil.

**Perbaikan (`shots.js`, staging scene saja, bukan mekanik):**
1. Predikat `clash` baru: proyektil hidup DAN kerusakan terlihat (HP salah
   satu < 100) DAN (bolt < 130 px dari target ATAU jarak fighter < 200 px).
   Setelah predikat terpenuhi, maju hanya 2 frame, dan frame HANYA dipakai
   bila proyektil masih hidup — bila bolt mendarat selama advance, frame
   itu dilewati dan pencarian berlanjut, jadi gambar selalu menunjukkan
   bolt yang sedang melayang, bukan sisa-sisanya.
2. Autopilot scene clash kini melempar bolt dari jarak dekat (gap 140–260
   px, bukan > 330 px). Temuan selama debug (skrip Node di `/tmp`,
   menjalankan modul simulasi yang sama): dengan bolt jarak jauh, bolt
   dan pertarungan dekat TIDAK PERNAH berbagi satu frame — bolt selalu
   mendarat sebelum jarak mengecil di bawah 240 px (dari 104 frame
   berproyektil dalam 3.000 frame simulasi, 0 frame berjarak < 240 px).
   Iterasi pertama (hanya predikat baru, tanpa pita jarak dekat) malah
   menangkap frame 151 tanpa bolt terlihat; iterasi kedua (jarak < 240 px
   wajib) tidak pernah terpicu dan jatuh ke fallback frame 5400
   (matchEnd). Pita jarak dekat adalah perbaikan yang membuat predikat
   bisa terpenuhi. Fallback kini juga mensyaratkan kerusakan terlihat,
   jadi tidak bisa lagi lolos untuk ronde yang masih segar.

**Bukti:** frame baru **293**, ronde 1, timer **58**, HP **78/72** (keduanya
terkuras), jarak fighter **109 px**, **1 projectile hidup**, combo 1,
kedua fighter dalam state `attack` — Kira melempar bolt (bola api
terlihat di tangannya) sementara Bram melompat masuk (jump-in) di
atasnya. Dilihat langsung di gambar: momen clash yang sesungguhnya,
bukan awal ronde. Ringkasan frame ini SAMA PERSIS antara hitungan Node
dan browser headless.

## T-3 (KECIL) — cover renggang, fighter kecil, langit kosong ~60%

**Perbaikan (`render.js` + `shots.js` + `main.js`):** scene `cover` kini
mengembalikan `view: { zoom: 1.45, cx: <tengah kedua fighter>, cy: 500 }`;
`renderer.draw(world, screen, view)` menerapkan zoom itu HANYA pada
lapisan dunia (panggung, fighter, partikel) — HUD digambar setelah
restore sehingga tetap satu frame penuh. Hanya scene screenshot yang
melewatkan `view`; permainan live tidak pernah zoom, jadi framing
gameplay utuh.

**Bukti:** frame cover TETAP frame **639** yang sama (HP 14 vs 22, combo 2,
hitstop 5, "2 HITS") — hanya framing yang berubah. Dilihat langsung:
tendangan Bram mendarat di Kira memenuhi frame, matahari senja di
belakang, langit kosong tidak lagi mendominasi.

## T-4 (KECIL) — teks rematch kontras tipis di atas matahari

**Perbaikan (`render.js`, cabang `PHASE_MATCH_END`):** teks "Press SPACE
for a rematch" kini digambar di atas pil gelap (`rgba(0,0,0,0.55)`,
selebar teks + 32 px) dengan outline hitam tebal (lineWidth 5). Perilaku
blink tidak berubah.

**Bukti:** dilihat langsung di `4-ko.jpg` baru — teks putih terbaca jelas
di atas matahari; frame KO tetap frame **1756** (BRAM WINS 2—0).

## Verifikasi (angka, semua dijalankan sesudah fix)

| # | Uji | Hasil |
|---|---|---|
| 1 | Re-shoot 4 screenshot, 2× (metode CDP yang sama dengan skrip parent, kualitas JPEG 82) | **BYTE-IDENTICAL 4/4.** Run 1 = run 2 = file repo: `1-cover.jpg` `9331724c…`, `2-title.jpg` `6f20ea51…`, `3-clash.jpg` `68d170da…`, `4-ko.jpg` `f65545de…` (sha256 penuh di bawah). Semua 1280×720, masing-masing ≤ 256 KiB (51.792 / 64.077 / 47.092 / 65.489 byte). Dua skrip berbeda (skrip fixer + `fighting-shoot.mjs` parent) menghasilkan byte yang sama untuk title — determinisme independen. |
| 2 | `main.ts` 2× (MAKEFUN_OUTPUT_DIR berbeda) | **dossier.json BYTE-IDENTICAL**, sha256 baru **`c08413e0a5d58fa32e13c6f034bc589b7e8e8cf19ec451446da8b11ea07280a7`**, 381.550 byte (berubah dari `467892c1…` / 427.113 byte — wajar, shots.js + screenshot berubah). |
| 3 | Kit check (`node cli/makefun.mjs check --kit <kit> --repo .`) | **4 passed / 1 failed / 15 skipped / 5 at submission** — sama seperti sebelum fix; FAIL hanya `transcripts_present` (wajar: bundle belum dibuat, tugas parent). |
| 4 | Playtest live headless (skrip parent: Space mulai, jalan + jab + kick + bolt kedua pemain) | **0 console error, 0 external request**, 11 request semua `localhost:8080`. |
| 5 | `vendor/makefun-game.ts` | **TIDAK diubah**, sha256 `dc671875…4376129` = manifest kit. |
| 6 | Ringkasan scene (browser, `window.__ember.summary()`) | cover frame 639 / title 150 / clash 293 / ko 1756 — sama persis dengan hitungan Node; cover + ko frame-nya tidak berubah, hanya framing/teks. |

### sha256 lengkap (file repo sesudah fix)

- `screenshots/1-cover.jpg`: `9331724cf0b7c98fdbb54f8aa5505d939c01b437fa725e68e1b6aad66f01056f`
- `screenshots/2-title.jpg`: `6f20ea516f1925e747b333c652132f46ff88e75cd05d1acf8ca793f6eeaadc25`
- `screenshots/3-clash.jpg`: `68d170da917dda6065142697b30d232d0ed0d0285ce673771e8b7aee725dcc42`
- `screenshots/4-ko.jpg`: `f65545de9061730e38c59d72fee1a816b795b1180bce0d2800eea062d74c903b`
- `dossier.json` (2 run): `c08413e0a5d58fa32e13c6f034bc589b7e8e8cf19ec451446da8b11ea07280a7`

## Catatan jujur — re-shoot vs byte file builder (temuan, bukan cacat fix)

File screenshot builder (HEAD `c829be3`) TIDAK bisa direproduksi
byte-per-byte dengan skrip shoot yang ada di sini: re-shoot kode HEAD
yang belum diubah dengan `fighting-shoot.mjs` menghasilkan byte yang
BERBEDA untuk keempat file (mis. title `6f20ea51…` vs HEAD
`514083ac…`), dan kualitas JPEG 80/85/90 semuanya juga berbeda
(ukuran 60.895 / 68.885 / 82.632 vs HEAD 76.246 byte). Adegan yang
dihasilkan sama (frame + ringkasan sama persis), jadi yang berbeda
adalah setelan/pembuat enkoder JPEG builder — kemungkinan Chrome 158
vs Chromium Playwright di sini. Artinya: catatan verifikasi parent di
TEST_REPORT.md ("Re-shoot 4 screenshot: SEMUA byte-identical dengan
repo") tidak berlaku untuk byte hasil capture — ringkasan scene-nya
cocok, byte-nya tidak. Konsekuensinya di sini: `2-title.jpg` berubah
byte (76.246 → 64.077 byte) meski adegannya identik (frame 150,
ringkasan sama), karena seluruh set di-shoot ulang dengan pipeline
kualitas-82 yang sama agar keempat file konsisten dan deterministik
2×. Bukan cacat entry; hanya soal reproduksibilitas byte antar
lingkungan capture.

## Yang TIDAK dilakukan (sesuai tugas)

- Tidak submit, tidak push ke GitHub — sesuai tugas; parent yang
  melanjutkan sim-judge → push → bundle → submit.
- Tidak mengubah mekanik gameplay, tidak menyentuh repo v1.
- Exec di sesi ini TIDAK terblokir execution-risk check (berjalan normal).
