# EMBERFALL VALE — Dossier

## Ide
Kamu seorang kartografer yang terdampar di lembah vulkanik berasap. Bukan
sekadar bertahan hidup: kamu memetakan lembah sambil mengumpulkan bahan,
membangun perkemahan, dan mengusir serigala — sampai fajar hari ke-6.

## Yang dinilai juri, dan di mana ia terlihat
- **Game survival lengkap**: karakter di dunia siang–malam (screenshot 1 siang,
  screenshot 2 malam + api unggun + serigala), readout HP/lapar/stamina/hangat,
  inventory 8 slot, sesuatu dikumpulkan (kayu/batu/beri) dan sesuatu dibangun
  (api unggun, tenda, pagar — screenshot 3 dengan menu bangun terbuka).
- **Kedalaman**: kumpul → craft → jawaban atas bahaya. Kayu + batu = api unggun
  (cahaya + hangat + masak); kayu + serat = tenda (tidur lewati malam); kayu =
  pagar (halangi serigala); kayu + batu = tombak (bunuh serigala). Pilihan
  nyata: beri dimakan mentah (+14 lapar) atau dimasak di api (+30 lapar, +5 HP)
  — tapi memasak butuh api yang butuh kayu yang butuh waktu siang.
- **Ritme siang–malam**: siang untuk kumpul dan bangun; malam gelap, dingin,
  dan serigala datang. Tidur di tenda melewati malam dengan harga 20 lapar.
- **Feel**: pungutan dan tebasan langsung terbaca (partikel + suara synth),
  kamera mengikuti pemain dan menunjukkan bahaya sebelum tiba, minimap (M)
  menampilkan serigala sebagai titik merah.
- **Tampilan**: dunia prosedural — gunung berapi berasap di timur laut, abu
  vulkanik, danau, lava yang membakar, bara beterbangan; HUD sewarna dunia
  (panel gelap, aksen kuning api).
- **Struktur**: 8 file source, satu pekerjaan tiap file, nama fungsi sesuai
  tugasnya (lihat README).

## Putaran perbaikan (1 Des, setelah mock judge 9/10 criteria, vs-Feed 1/3)
Alasan juri: UI berbahasa Indonesia membatasi kejelasan, dunia terasa
sepi/datar, dan tidak ada cuaca. Yang diubah — tanpa menyentuh mekanik inti
dan tanpa mengubah seed (seed 7 tetap, layout node/terrain identik):
- **UI bahasa Inggris penuh**: HUD (Hunger, Warmth), objektif ("Survive
  until dawn of Day 6 — Day X / 5"), inventory (Wood, Stone, Fiber, Berry,
  Mushroom, Cooked, Spear, Carried), menu bangun (Campfire, Tent, Wooden
  Fence, Spear + deskripsi), semua pesan aktivitas, hint kontrol, layar
  judul/menang/kalah. Tidak ada lagi teks Indonesia di layar mana pun.
- **Cuaca — rain squall**: tiap hari ada 1–2 hujan singkat (14–24 detik,
  jeda 45–90 detik, squall pertama paling cepat 45 detik setelah mulai).
  Visual: garis hujan miring, riak di danau, langit menggelap sedikit, dan
  pill "☔ Rain — campfires burn out faster" di HUD. Efek gameplay: api
  unggun kehilangan fuel selama hujan (habis dalam ~45 detik hujan) dan
  padam bila fuel habis ("The rain drowned your campfire!") — api yang
  baru dinyalakan selamat dari satu squall, dua squall beruntun bisa
  memadamkannya. Screenshot 3 kini menampilkan hujan siang + menu bangun.
- **Variasi visual dunia**: bunga liar (5 warna), semak berbunga, batu
  besar, rumpun rumput lebih padat, bercak daun gugur dan tanah, plus patch
  tile rumput gelap/terang supaya tidak monoton. Murni dekoratif: tanpa
  collision, tanpa gather, digambar setelah node/ember supaya layout dunia
  lama tidak bergeser.
- Ash storm malam TIDAK ditambahkan — hujan sudah cukup sebagai event cuaca.

## Sistem
- Dunia 64×64 tile, seed deterministik (mulberry32 + value noise).
- Hari = 120 detik; jam 08:00–20:00 terang, 20:00–06:00 malam.
- Lapar habis ~4 menit, hangat malam habis ~2,5 menit di udara terbuka.
- Hujan: squall 14–24 detik, api unggun kehilangan 1/45 fuel per detik
  hujan; api padam bila fuel habis dan harus dibangun ulang.
- Serigala: spawn tiap ~18 detik malam, maks 2 + nomor hari, HP 30, dmg 9.
- Menang: fajar hari ke-6. Kalah: HP 0 (lapar, dingin, lava, serigala).

## Kontrol
WASD/panah gerak, Shift lari, E kumpul/masak/tidur/letak bangunan, Q/B menu
bangun, 1–4 resep, 1–8 slot, F makan, Space serang, M peta, P/Esc jeda,
Enter mulai/ulang.

## Screenshots (semua render asli dari kode game, seed 7)
1. `1-day.jpg` — siang hari cerah: pemain mengumpulkan kayu, HUD lengkap (bahasa Inggris), resource di sekitar, bunga liar dan rumpun rumput.
2. `2-night.jpg` — malam: api unggun menyala, dua serigala mendekat, kegelapan di luar cahaya.
3. `3-craft.jpg` — hujan siang (rain squall + pill hujan di HUD), menu bangun terbuka, inventory terisi, api unggun + tenda + pagar sudah berdiri.
4. `4-win.jpg` — layar menang: bertahan 5 hari, fajar hari ke-6.

## Teknologi
Canvas 2D, ES modules, tanpa library, tanpa aset eksternal, tanpa network.
Suara: WebAudio synth. `main.ts` (Node 22) menyalin game/ + screenshots/ ke
/output dan menulis dossier.json lewat vendor/makefun-game.ts (kit, tak diubah).
