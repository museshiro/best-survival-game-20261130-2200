# EMBERFALL VALE — Make the best survival game

[![Make the best survival game](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/museshiro/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/museshiro/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

[Make the best survival game — bounty page](https://make.fun/bounty/best-survival-game-20261130-2200)

Kamu seorang kartografer yang terdampar di **Emberfall Vale**, lembah vulkanik
berasap. Kumpulkan kayu, batu, beri, jamur dan serat. Bangun api unggun, tenda
dan pagar kayu. Buat tombak. Masak beri di api. Dan bertahanlah **5 hari** —
karena setiap malam, serigala-serigala turun dari kabut.

## Cara main

Serve `game/` lalu buka di desktop Chrome (tanpa build step, tanpa network):

```sh
node serve.ts
# http://localhost:8080
```

| Kontrol | Aksi |
| --- | --- |
| WASD / panah | Bergerak (Shift = lari, pakai stamina) |
| E (tahan) | Kumpulkan kayu / batu / beri / jamur / serat |
| E (dekat api unggun) | Masak 1 beri mentah jadi beri masak |
| E (dekat tenda, malam) | Tidur — lewati malam, +30 HP |
| Q / B | Menu bangun |
| 1–4 (menu bangun) | Api unggun / tenda / pagar / tombak |
| 1–8 | Pilih slot inventory |
| F | Makan isi slot yang dipilih |
| Space | Serang dengan tombak (atau tangan kosong) |
| M | Peta mini lembah |
| P / Esc | Jeda |

## Sistem survival

- **Siang–malam penuh**: satu hari = 120 detik. Malam gelap, hanya cahaya api unggun dan lentera yang menembusnya.
- **Lapar, dingin, stamina**: lapar menguras HP saat kosong; malam menguras kehangatan kecuali dekat api unggun atau tenda; lari menguras stamina.
- **Serigala malam**: muncul tiap malam, memburu dari kegelapan, bisa diusir dengan tombak atau dihalangi pagar kayu.
- **Menang / kalah**: bertahan sampai fajar hari ke-6 = menang; HP 0 = kalah.
- **Dunia deterministik**: seed yang sama selalu membangun lembah yang sama (gunung berapi di timur laut, danau, hutan, lava).

## Teknologi

- Canvas 2D top-down, semua art digambar prosedural dari kode — tanpa aset eksternal.
- Suara WebAudio synth (pungutan, tebasan, lolongan serigala, derak api) — tanpa file audio.
- Tanpa library, tanpa network request. `?seed=N` menentukan dunia; `?shot=day|night|craft|win` menata adegan screenshot dari aturan permainan yang sebenarnya.

## Struktur source

- `game/src/config.js` — semua angka tuning
- `game/src/random.js` — RNG deterministik + value noise terrain
- `game/src/world.js` — simulasi: terrain, resource, bangunan, serigala, siklus hari
- `game/src/render.js` — semua gambar canvas + HUD + layar
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synth WebAudio
- `game/src/shots.js` — penataan 4 adegan screenshot lewat autopilot
- `game/src/main.js` — boot + loop 1/60 detik

Lihat `DOSSIER.md` untuk ringkasan desain lengkap.

Referral: `xrr5vp10`
