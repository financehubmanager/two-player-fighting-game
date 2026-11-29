# BUILD REPORT — EMBER CLASH (best-two-player-fighting-game-20261129-1200)

**Repo lokal:** `/home/hatch/workspace/makefun/fighting-game-r2/`
**Bounty:** Make the best two-player fighting game — $100, 50 tempat (#1 $20).
Entries tutup 30 Nov 2026 19:00 WIB; blind rounds 4x, R1 cutoff 30 Nov 01:00 WIB.
**Status:** SIAP TESTER. JANGAN submit dari sini — repo GitHub, push, bundle,
dan submit adalah tugas parent (lihat "Yang belum" di bawah).

**Catatan sesi:** repo ini ditulis ulang dari nol di sesi yang dimulai SETELAH
bounty dibuka (19:00 WIB 29 Nov 2026). Tidak ada file source yang dibaca,
dibuka, atau disalin dari repo v1 (`~/workspace/makefun/fighting-game/`);
yang dibaca hanya BUILD_REPORT.md v1 (prosa desain) dan dokumen kit.
Semua file game di repo ini ditulis fresh di sesi ini.

## Yang dibangun

**EMBER CLASH** — duel 2 pemain original di atas Cinder Terrace, kaki gunung
berapi saat senja. Dua fighter buatan sendiri (bukan karakter game komersial):

- **KIRA "the Ember Fox"** — merah/oranye, ramping, telinga rubah, ekor,
  cepat dan ringan (jab 5, kick 10, bolt cooldown 78 frame).
- **BRAM "the Stone Ox"** — teal/slate, besar, tanduk, shoulder pad,
  lambat dan berat (jab 6, kick 13, bolt cooldown 118 frame).

Best of 3 ronde, timer 60 detik/ronde, pertama sampai 2 ronde menang.
Kontrol: P1 A/D gerak, W lompat, S block, F jab, G kick, Q ember bolt;
P2 ←/→/↑/↓, K jab, L kick, P bolt. Klik atau Space untuk mulai,
Space untuk rematch, Esc pause. Tendang di udara = jump kick, dengan
air control (gerak horizontal saat melompat).

Mekanik (semua di `game/src/config.js` sebagai tabel frame data):
jab (startup 4 / aktif 3 / recovery 8, jangkauan 84), kick (9/4/16,
jangkauan 124), ember bolt (proyektil 560 px/detik, cooldown),
air kick, block (chip damage 1), hitstop (3–5 frame), blockstun,
knockback, combo counter + damage scaling (1, 1, 0.8, 0.6, 0.5, 0.4),
input buffer 6 frame, KO slow-motion, screen shake, hit spark / block
spark / debu / ember melayang, meter kesiapan bolt di bawah tiap health
bar, dan SFX synth WebAudio (tanpa file audio).

## Kenapa menang — menurut kriteria juri, berurut

1. **Complete two-player fighting game, shown in screenshots** — 4 screenshot
   menunjukkan semua yang diminta: 2 fighter satu layar, health bar,
   gerakan dengan jangkauan berbeda (jab pendek, kick panjang, bolt
   proyektil, jump kick), dan ronde yang berakhir dengan pemenang
   (`4-ko.jpg`: "BRAM WINS", skor ronde 2—0). Title screen menunjukkan
   kontrol kedua pemain.
2. **Fun and depth** — frame data yang bisa dipelajari (jab cepat vs kick
   lambat-berjangkauan, bolt dari jauh dengan cooldown), block vs chip
   damage, jump kick untuk melewati proyektil, combo scaling supaya satu
   kesalahan tidak mengakhiri ronde, air control untuk jump-in.
3. **Feel and polish** — hitstop membekukan kedua fighter saat pukulan
   mendarat, block terbaca (spark biru + blockstun), input buffer 6 frame
   ("inputs that come out when you mean them"), KO slow-mo + shake,
   meter bolt yang terlihat.
4. **Look and originality** — fighter berbeda siluet dan warna (ramping
   oranye vs besar teal), panggung senja gunung berapi yang tidak
   mengganggu sprite, hit spark kuning yang mendarat. Nama, karakter,
   dan panggung 100% original; tidak ada aset/nama dari game komersial.
5. **Structure** — 11 file sumber, satu pekerjaan jelas per file, dinamai
   sesuai fungsinya: `config` (tuning + frame data), `random` (seeded RNG),
   `fighters` (state + hitbox/hurtbox/pushbox), `world` (simulasi),
   `input` (keyboard 2 pemain + mouse + buffer), `audio` (SFX synth),
   `effects` (partikel), `render` (panggung + fighter + HUD),
   `shots` (scene deterministik), `main` (loop fixed-step).
   Dossier menampilkan semuanya dalam load order.

## Screenshot (4 file, cover = 1-cover.jpg)

| File | Isi | Ukuran |
|---|---|---|
| `1-cover.jpg` | Tendangan Bram mendarat di Kira, flash + "2 HITS", HP 14 vs 22 | 58.911 byte |
| `2-title.jpg` | Title EMBER CLASH + kartu kontrol P1/P2 + kedua fighter | 76.246 byte |
| `3-clash.jpg` | Kira melompat + ember bolt Bram melayang di tengah frame | 54.708 byte |
| `4-ko.jpg` | "BRAM WINS", Kira terbaring (mata X), Bram pose menang, 2—0 | 75.765 byte |

Semua 1280×720 JPEG (long side 1280 ≤ 1280, short side 720 ≥ 480,
masing-masing ≤ 256 KiB). Diambil lewat `?shot=<nama>&seed=1` dari
`shots.json` — scene memainkan aturan asli dengan autopilot
deterministik, bukan komposit.

## Verifikasi (angka)

- **Re-shoot 2×:** keempat screenshot byte-identical (sha256 sama persis).
- **main.ts 2×:** `dossier.json` byte-identical,
  sha256 `467892c1beac8c06827c9e8387a11255da27dadc74625549439f1a774a5b086e`,
  427.113 byte (cap 1,5 MiB). Game block: 11 source file, 69.445 byte.
- **vendor/makefun-game.ts TIDAK diubah:** sha256 sama dengan manifest kit
  (`dc671875…4376129`).
- **Uji logika dunia** (`/tmp/ember2-worldtest.mjs`, 15/15 PASS, modul
  simulasi yang sama dengan yang dijalankan browser): jab Kira 5 damage +
  hitstun; block = chip 1 + blockstun; combo kick Bram 13 lalu jab 6 dengan
  counter 2; bolt spawn setelah startup + hit 8; KO → roundEnd, pemenang
  1—0, ronde berikut intro; timer habis → HP lebih tinggi menang; 2 ronde
  menang → matchEnd.
- **Playtest live headless** (Chrome 158, input keyboard via CDP: Space
  mulai, jalan + jab + kick + bolt kedua pemain): 0 console error,
  0 failed request, 11 request (semua `localhost:8082`, tidak ada request
  eksternal), kedua pemain bergerak (x 380→576, 900→762), HP berkurang
  (100→79 dan 100→82), timer berjalan 60→55. Screenshot playtest di
  `/tmp/ember2-playtest2.jpg`.
- **Kit check** (`node cli/makefun.mjs check --kit . --repo .`,
  commit `d133cba`): **4 passed / 1 failed / 15 skipped** —
  PASS competition_open (bounty buka, now di antara 12:00 UTC 29 Nov dan
  deadline 12:00 UTC 30 Nov), snapshot (21 file, 404.777 byte),
  license_osi (MIT), entrypoint (main.ts node22). FAIL hanya
  transcripts_present (wajar: bundle belum dibuat — tugas parent).
  5 check "at submission" (repo_public, repo_owner,
  repo_created_after_open, commit_in_repo, duplicate_snapshot) menunggu
  repo GitHub + push + submit oleh parent.

## Cacat yang ditemukan dan diperbaiki selama build

1. Tidak ada air control — fighter melompat lurus ke atas sehingga jump-in
   tidak pernah menutup jarak dan scene clash tidak pernah terpicu.
   Perbaiki: gerak horizontal 0,75× saat jump, 0,6× saat attack di udara;
   autopilot kini mengarahkan lompatan ke arah lawan.
2. Scene clash menangkap bolt tepat saat spawn (masih di tangan).
   Perbaiki: setelah predikat terpenuhi, maju 18 frame agar bolt terlihat
   di tengah frame.
3. Fighter title tertutup kartu kontrol. Perbaiki: scene title
   menggeser fighter ke x=150 / x=1130.
4. "N HITS" tampil dua kali (HUD + teks melayang). Perbaiki: HUD combo
   dihapus, hanya teks melayang yang tampil.
5. Favicon 404 di console log. Perbaiki: `<link rel="icon" href="data:,">`.
6. KeyP sempat terdaftar sebagai pause SEKALIGUS bolt P2 — pause kini
   hanya Escape.
7. `createWorld` awalnya mengembalikan wrapper `{state, step}` sementara
   shots/main membaca field langsung — disatukan: world ADALAH state-nya
   dengan `step()` menempel.

## Yang belum (tugas parent — BUKAN builder)

1. **Repo GitHub + push + `.makefun/owner.json`** — repo harus dibuat
   SETELAH bounty dibuka (2026-11-29T12:00:00Z = 19:00 WIB) di akun
   `financehubmanager`.
2. **Bundle transkrip** — `transcripts_present` FAIL di check (wajar:
   belum ada bundle). Sesi build ini dimulai setelah opening, jadi
   `thinking_in_window` harus lolos.
3. **Submit** — hanya setelah 1–2 di atas; R1 cutoff 30 Nov 01:00 WIB.
   Perhatian: check di bawah dijalankan sebelum bundle; parent yang
   menjalankan ulang check dengan bundle.

## Keterbatasan yang diketahui

- Tanpa AI lawan: game ini murni 2 pemain lokal (sesuai brief bounty).
  Autopilot hanya ada di scene screenshot, bukan mode permainan.
- Tanpa musik latar (hanya SFX); tanpa super meter (sengaja: bolt
  cooldown sudah memberi pilihan jarak jauh).
- Fighter digambar prosedural (vektor), bukan sprite bitmap — gaya
  disengaja agar tajam di segala ukuran dan tanpa aset eksternal.
- Tidak ada pengujian di perangkat fisik; verifikasi hanya headless
  Chrome 158 + Node 24.22.1.
