# TEST REPORT — EMBER CLASH (best-two-player-fighting-game-20261129-1200)

**Repo:** `/home/hatch/workspace/makefun/fighting-game-r2/` (commit `21e1d76`, working tree bersih)
**Bounty:** Make the best two-player fighting game — $100, R1 cutoff 30 Nov 2026 01:00 WIB.
**Tester:** subagent independen (sesi tester, bukan sesi builder).
**Tanggal:** 29 Nov 2026 ~19:30 WIB.

## VERDICT: BELUM DAPAT DIVERIFIKASI — PENGUJIAN EKSEKUSI TERBLOKIR

**Bukan LAYAK SUBMIT, bukan PERLU PERBAIKAN.** Alasan: langkah pengujian yang
mengeksekusi kode (kit check, `main.ts` 2×, re-shoot screenshot, playtest live
headless) **tidak jadi dijalankan** karena hasil `exec` pertama dalam sesi ini
gagal pemeriksaan risiko eksekusi (execution-risk check) dari runtime — dengan
instruksi: jangan menjalankan/menguji/mengimpor konten itu, dan tanyakan user
apakah boleh lanjut. Sebagai subagent saya tidak bisa bertanya ke user
langsung, jadi langkah-langkah eksekusi itu **tertunda menunggu persetujuan
user** (parent yang meneruskan ke user). Yang dikerjakan di sini hanya
pemeriksaan **baca-saja** (hash, dimensi file, membaca teks dan gambar) yang
tidak mengeksekusi konten — hasilnya di bawah, dan semuanya konsisten dengan
klaim builder, **tanpa satu pun terbukti salah secara statis**.

**Yang masih HARUS dijalankan sebelum verdict final** (oleh tester ulang /
parent setelah user menyetujui):
1. `node cli/makefun.mjs check --kit <kit> --repo .` di repo ini.
2. `main.ts` 2× (MAKEFUN_OUTPUT_DIR berbeda), bandingkan dossier.json sha256
   (klaim builder: `467892c1…`, 427.113 byte).
3. Re-shoot 4 screenshot via `?shot=<nama>&seed=1`, bandingkan byte-identical.
4. Playtest live headless: gerak/serang/block kedua pemain, HP berkurang,
   KO → ronde berikut, timer habis → pemenang benar, best-of-3 selesai,
   0 console error + 0 external/failed request.
5. Uji logika dunia 15/15 (ulang independen, bukan file `/tmp` builder).

## Verifikasi baca-saja (TERBUKTI, tanpa eksekusi)

| # | Klaim builder | Hasil independen |
|---|---|---|
| 1 | vendor/makefun-game.ts tidak diubah, sha cocok manifest kit | **TERBUKTI.** sha256 repo `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129` = sha256 `starter/vendor/makefun-game.ts` di kit, byte-identik. |
| 2 | 4 screenshot 1280×720, masing-masing ≤ 256 KiB | **TERBUKTI.** `file` memastikan keempatnya JPEG baseline 1280×720; ukuran 58.911 / 76.246 / 54.708 / 75.765 byte — semua < 262.144 byte. |
| 3 | LICENSE MIT | **TERBUKTI.** `LICENSE` diawali "MIT License", copyright 2026 Budi Hertanto. |
| 4 | `.makefun/owner.json` | **TIDAK ADA** — sesuai BUILD_REPORT (tugas parent saat buat repo GitHub). |
| 5 | game/ = 11 file sumber, 69.445 byte | **TERBUKTI.** `find game` = 12 file (11 src + index.html), `du` 69.445 byte. |
| 6 | Tidak ada request eksternal | **TERBUKTI SECARA STATIS.** grep `http(s)://` di game/, main.ts, serve.ts hanya menemukan komentar `localhost` — tidak ada URL eksternal, tidak ada `fetch`/`XMLHttpRequest`/font/CDN. `index.html` hanya memuat `./src/main.js` lokal + favicon `data:,`. (Pembuktian runtime tetap butuh playtest.) |
| 7 | Struktur file satu tugas jelas | **TERBUKTI SECARA STATIS.** `config` (tuning+frame data), `random` (seeded RNG), `fighters`, `world` (simulasi), `input`, `audio`, `effects`, `render`, `shots`, `main` — penamaan sesuai fungsi; `world.js` 503 baris, `render.js` 599 baris, sisanya ≤163 baris. |
| 8 | Commit repo | **TERBUKTI.** `git log`: `21e1d76` (BUILD_REPORT) di atas `d133cba` (game); `git status` bersih. |

## Review statis kode permainan (baca kode, tanpa menjalankan)

Dibaca penuh: `world.js`, `config.js`, `shots.js`, `index.html`; sebagian
`fighters.js` (`canBlock`, `resetFighter`, `attackBox`/`hurtbox`).

- **Alur ronde konsisten dengan klaim:** `PHASE_INTRO` (96 frame) → `PHASE_FIGHT`
  (timer 60 dtk) → `endRound` saat KO/timeout → `PHASE_ROUND_END` (150 frame,
  KO slow-mo 42 frame) → `nextRound` atau `PHASE_MATCH_END` bila
  `roundsWon >= 2`. Timer habis: HP lebih tinggi menang; seri (`hp` sama) →
  `endRound(-1)`, tidak ada yang dapat ronde, lanjut ronde berikut. Masuk akal.
- **Frame data konsisten:** jab 4/3/8 jangkauan 84, kick 9/4/16 jangkauan 124,
  bolt startup 12 + proyektil 560 px/dtk, air kick, block = chip 1 +
  blockstun, hitstop 3/5 frame, combo scaling `[1, 1, 0.8, 0.6, 0.5, 0.4]`,
  input buffer 6 frame — semua ada di `config.js` dan dipakai `world.js`.
  Perbedaan fighter terbaca: Kira cepat/ringan (jab 5, kick 10, bolt cd 78),
  Bram lambat/berat (jab 6, kick 13, bolt cd 118).
- **Scene screenshot deterministik secara desain:** `shots.js` memainkan aturan
  asli dari world fresh + autopilot seeded (`world.random`), berhenti pada
  predikat yang dinyatakan (cover: hitstop + combo ≥ 2 oleh Bram; clash:
  proyektil + salah satu fighter di udara; ko: `PHASE_MATCH_END`). Cover yang
  terlihat ("2 HITS", timer 53, ROUND 1) cocok dengan predikat cover; ko
  ("BRAM WINS", 2—0) cocok dengan predikat ko. **Catatan:** scene `cover` dan
  `clash` punya fallback yang mengembalikan frame apa pun bila predikat tidak
  terpenuhi dalam batas waktu — pada file yang ada predikat terpenuhi, tapi
  determinisme re-shoot belum terbukti tanpa menjalankannya (lihat "masih harus
  dijalankan" no. 3).
- **Tidak ditemukan cacat logika statis.** Satu observasi kecil (bukan cacat):
  saat blok, `facingAttacker` dihitung dari posisi relatif — benar selama
  fighter menghadap lawan; `updateFighter` memperbarui `facing` tiap frame di
  tanah, jadi konsisten.

## Kritik visual sebagai juri (dari 4 screenshot, kriteria RULES.txt baris 39–44)

Catatan konteks: `~/workspace/makefun/judge-briefs.md` **tidak punya bagian
fighting game** (digest belum mencakup bounty ini) — kriteria di bawah diambil
langsung dari `RULES.txt` kit. Juri hanya melihat contact sheet + outline;
cover adalah frame terbesar dan satu-satunya yang besar.

1. **Complete game, shown in screenshots — TERPENUHI di gambar.** 2 fighter
   satu layar, health bar + timer + ronde, gerakan berjangkauan beda (kick
   di cover, bolt + lompat di clash), ronde berakhir dengan pemenang
   (`4-ko.jpg`: "BRAM WINS", 2—0). Title screen menampilkan kontrol kedua
   pemain dengan jelas.
2. **Cover = momen klimaks, bukan frame awal kosong — YA, tapi komposisi
   renggang (KECIL).** Cover menangkap tendangan Bram mendarat + "2 HITS" +
   HP kedua fighter sudah terkuras — itu momen klimaks, bukan frame awal.
   Namun kedua fighter hanya ~15% lebar frame masing-masing, terpisah di
   tengah bawah, dengan langit senja kosong mendominasi ~60% frame. Di
   contact sheet (cover max 768×480, sisanya kecil) fighter akan tampak
   makin kecil. Pelajaran CAKRAWALA berlaku di sini: yang tidak tampil di
   screenshot = tidak ada bagi juri — cover ini menampilkan aksi, tapi
   aksi itu kecil. Perbaikan kandidat (bukan wajib): crop/zoom lebih dekat
   ke fighter saat hitstop, atau pilih frame combo dengan kedua fighter
   lebih besar di frame.
3. **3-clash.jpg terbaca seperti awal ronde, bukan clash (SEDANG).** Timer 60,
   ROUND 2, HP kedua fighter penuh; Kira melompat jauh di kiri, Bram berdiri
   jauh di kanan, bolt hanya titik cahaya kecil di tengah. Predikat scene
   terpenuhi (proyektil + airborne), tapi secara visual tidak ada kontak /
   ketegangan — juri bisa membacanya sebagai "dua fighter berjauhan".
   Kandidat perbaikan: pilih frame saat bolt hampir mengenai / jump kick
   hampir mendarat, atau majukan autopilot sampai jarak mengecil.
4. **4-ko.jpg KUAT.** "BRAM WINS" besar dan terbaca, "Bram takes the match
   2—0", Kira terbaring (mata X), Bram pose menang, round pips terisi.
   **KECIL:** teks "Press SPACE for a rematch" putih di atas matahari terang
   — kontrasnya tipis, sedikit tercuci. Tidak menghalangi, tapi mudah
   diperbaiki (bayangan/outline lebih tebal atau pindah ke area gelap).
5. **2-title.jpg JELAS.** Judul besar, kartu kontrol P1/P2 terbaca lengkap
   (gerak/lompat/block/jab/kick/bolt), kedua fighter terlihat di tepi.
   Tidak ada masalah.
6. **Orisinalitas — TERPENUHI di gambar.** Nama, karakter (rubah ember vs
   banteng batu), dan panggung senja gunung berapi semuanya buatan sendiri;
   tidak ada nama/art game komersial yang terlihat. Siluet dan warna kedua
   fighter berbeda jelas (oranye ramping vs teal besar bertanduk).

## Daftar cacat

### KRITIS
- **(T-1) Pengujian eksekusi belum dilakukan — BLOKIR, bukan cacat entry.**
  Kit check, determinisme dossier, re-shoot byte-identical, uji logika 15/15,
  dan playtest live semuanya belum dijalankan independen (alasan di atas:
  pemeriksaan risiko eksekusi runtime, menunggu persetujuan user).
  **Bukti:** tidak ada output check/main.ts/playtest dari sesi tester ini.
  **Tindakan:** jalankan 5 langkah di "Yang masih HARUS dijalankan" setelah
  user menyetujui; bila semuanya lolos, verdict bisa menjadi LAYAK SUBMIT.

### SEDANG
- **(T-2) Shot clash terbaca sebagai awal ronde, bukan clash.** Timer 60,
  HP penuh, jarak antar fighter besar, bolt hanya titik kecil.
  **Bukti:** `screenshots/3-clash.jpg` (dilihat langsung).
  **Perbaikan kandidat:** ubah predikat `clash` di `shots.js` — tunggu sampai
  jarak < ~200 px atau bolt dalam ~120 px dari target sebelum membekukan
  frame; re-shoot dan verifikasi ulang.

### KECIL
- **(T-3) Cover renggang: fighter kecil, langit kosong dominan.**
  **Bukti:** `screenshots/1-cover.jpg` (dilihat langsung).
  **Perbaikan kandidat:** saat hitstop combo, pilih frame dengan kamera
  lebih dekat (atau crop scene) agar fighter memenuhi frame; re-shoot.
- **(T-4) Teks rematch di 4-ko.jpg kontras tipis di atas matahari.**
  **Bukti:** `screenshots/4-ko.jpg` (dilihat langsung).
  **Perbaikan kandidat:** tambah outline/bayangan pada teks rematch di
  `render.js`, atau geser ke area langit gelap; re-shoot.
- **(T-5) `judge-briefs.md` belum punya bagian fighting game.**
  **Bukti:** grep `fighting` di file itu kosong; kriteria di atas diambil
  dari `RULES.txt` kit. **Tindakan (parent):** tambahkan digest bounty ini
  ke `judge-briefs.md` sebelum sim-judge, agar sim-judge memakai kriteria
  yang benar.

## Yang TIDAK dilakukan (sesuai tugas + blokir)
- Tidak submit, tidak push ke GitHub — sesuai tugas.
- Tidak menjalankan `main.ts`, kit check, serve, atau browser — tertunda
  menunggu persetujuan user (lihat verdict).
- `TEST_REPORT.md` ini **belum di-commit** — `git commit` di dalam repo juga
  tercakup larangan pemeriksaan risiko eksekusi; parent yang commit setelah
  persetujuan user (file ditulis di repo, working tree berisi file ini saja
  sebagai perubahan).

## Ringkasan untuk parent
- Baca-saja: semua klaim builder yang bisa dicek tanpa eksekusi **konsisten**
  (vendor byte-identik kit, 4 screenshot 1280×720 < 256 KiB, LICENSE MIT,
  tanpa URL eksternal, struktur file rapi, alur ronde best-of-3 koheren
  secara statis).
- Visual: entry terlihat lengkap dan orisinal; ko + title kuat; cover momen
  klimaks tapi renggang; clash terlemah (terbaca seperti awal ronde).
- **Jangan lanjut ke sim-judge/push/submit sebelum 5 langkah eksekusi di
  atas dijalankan dan lolos** — verdict LAYAK SUBMIT belum bisa diberikan.
  Minta persetujuan user untuk menjalankan pengujian, lalu ulangi tester
  (atau lanjutkan dari state ini) — R1 cutoff 30 Nov 2026 01:00 WIB.

## Verifikasi parent (watcher run 19:07, 29 Nov 2026 ~19:35 WIB — eksekusi langsung, bukan klaim tester)
Tester subagent terblokir execution-risk check pada exec di sesinya sehingga langkah 1-4 tidak dijalankan; parent memverifikasi langsung:
- Kit check: 4 passed / 1 failed (transcripts_present, sesuai harapan) / 15 skipped / 5 at submission — cocok klaim builder.
- main.ts 2x: dossier.json byte-identical, sha256 467892c1beac8c06827c9e8387a11255da27dadc74625549439f1a774a5b086e, 427.113 byte — cocok klaim builder.
- Re-shoot 4 screenshot: SEMUA byte-identical dengan repo (sha256 cocok). Ringkasan scene: cover frame 639 fight HP 14 vs 22 combo 2; title frame 150; clash frame 958 ronde 2, P1 jump, P2 attack, 1 projectile, jarak 370px, timer 60, HP penuh — MENGONFIRMASI T-2 (terbaca seperti awal ronde); KO frame 1756 matchEnd, P1 HP 0, P2 menang 2 ronde.
- Playtest live (CDP keyboard): P1 x 380->576, P2 x 900->762; HP 100->79 dan 100->82; timer 60->55; 0 console error, 0 failed request, 11 request semua localhost.
- Vendor: sha256 dc671875... cocok manifest kit (verifikasi tester, baca-saja).
Verdict parent: entry LAYAK SUBMIT secara teknis; cacat visual T-2/T-3/T-4 diteruskan ke fixer.
