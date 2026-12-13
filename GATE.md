# KARTU GATE — best-turn-based-tactics-game-20261213-1600

- Rank key: judge pairwise win-rate (Bradley-Terry) dari contact sheet screenshot
  (cover 768x480 + 3 kecil) + outline source. Bukan skor gameplay otomatis.
- Rubrik judge resmi (urutan penting): 1) game tactics lengkap terlihat di
  screenshot (grid, unit dgn move/range, turn order, musuh di map yang berakhir);
  2) fun & depth (posisi, ability kombinasi, terrain mengubah rencana);
  3) feel & polish (preview damage, turn resolve bersih, feedback miss + alasan);
  4) look & originalitas (grid terbaca, siluet kelas beda, overlay tidak menutupi
  board, bukan copy game komersial); 5) struktur source satu-tugas per file.
- Gate: tidak ada angka resmi. Turunan jujur: self-judge >= 80/100 pada rubrik
  5 kriteria (20/kriteria) + checklist kriteria-1 semua terlihat di cover +
  gate validitas lolos (game_files, references, screenshots, dossier_matches).
  Di bawah itu = latihan, NO-GO submit.
- Tempat berbayar: 50 (pot $100; #1 $20 ... #15-50 $1).
- Teknik D (judge-format): 5 konsep dinilai self-judge rubrik sebelum pilih:
  1. Emberfall Tactics — grid 12x9, initiative interleaved, terrain
     hutan/bukit/sungai/jembatan/benteng/jalan, forecast penuh, 3 map. Skor 88.
  2. Isometric tactics — siluet bagus tapi overlay+teks menyusut buruk. Skor 71.
  3. Hex-grid wargame — depth tinggi, keterbacaan cover rendah. Skor 74.
  4. Card-driven tactics — ability kombinasi kuat, grid kurang dominan. Skor 76.
  5. Roguelike single-map — replay tinggi, campaign/map-berakhir lemah. Skor 70.
  Dipilih: konsep 1 (skor konsep tertinggi, kriteria-1 paling terlihat di cover).
- Fee: $0, modal: tidak ada.
- Kuota parent: day cap 6, taken 0, left 6.
- Deadline: 2026-12-14T16:00:00Z. Sesi builder mulai setelah open 2026-12-13T16:00Z;
  build lama pra-open dihapus tanpa dibaca, semua kode ditulis ulang di sesi ini.

## Grade lokal (self-judge rubrik resmi, 20/kriteria)
- Putaran 1 (screenshot pertama): K1 lengkap 17, K2 depth 16, K3 polish 16,
  K4 look 14 (path preview ke tile terjauh terlihat aneh, teks terrain
  overflow panel, unit tepi terpotong), K5 struktur 18. Total 81/100.
  Autoplay belum menang map 1 (balance keras, stall mend).
- Tuning: balance pemain naik (Knight/Archer/Mage ATK+HP, Raider/Brute HP
  turun), teks terrain di-wrap, path preview diarahkan ke musuh, autoplay
  pakai ability + jarak path terrain.
- Putaran 2 (screenshot final): K1 18 (cover: grid+turn order+forecast
  LETHAL+brackets; shot2 move overlay+path; shot3 enemy turn; shot4 victory),
  K2 17 (terrain/ability combo/AI terbukti di log), K3 17 (forecast alasan,
  miss reason, floater, animasi), K4 16 (siluet beda, overlay transparan,
  teks besar), K5 18 (8 file satu-tugas, nama fungsi jelas). Total 86/100.
- Margin vs gate: +6 di atas gate 80. Checklist kriteria-1 di cover: grid ya,
  unit+range ya (brackets+forecast), turn order ya, musuh ya, map berakhir
  (shot4 victory). Gate validitas lokal: main.ts 2x byte-identik, dossier
  772.212 byte, 4 screenshot <=256KiB, tanpa network ref, vendor unchanged.
- Keputusan submit: GO (layak antar siap-submit) — submit tetap butuh Gas
  user terpisah, builder tidak submit.
