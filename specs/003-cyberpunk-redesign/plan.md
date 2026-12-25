# Plan: Redesign Cyberpunk "Night Shift"

**Status**: Selesai (fase 0–5) · **Tanggal**: 2026-12-25
**Scope**: `/`, `/projects`, `/contact`, layout, metadata. `apps/devtools/` tidak disentuh.

## 1. Konsep

Portofolio menjadi satu malam kerja seorang programmer di kota neon. Pengunjung mulai di
meja kerja, lalu kamera menyusuri jalan kota. Setiap section punya padanan di dunia IT:

| Section | Sekarang | Menjadi | Set 3D |
|---|---|---|---|
| Hero | Kapal, bintang, neural links | `~/rangga` di workstation | Meja, monitor, tower PC, neon `</>` |
| Mission | 00 — Flagship Mission, Mars | `00 // main process` | AI core Sirius: inti menyala, cincin agent |
| About | 01 — Pilot Dossier, Terra | `01 // whoami` | Terminal kios dan papan neon |
| Experience | 02 — Flight Log, stasiun | `02 // git log` | Lorong rak server |
| Skills | 03 — Star System, asteroid | `03 // dependencies` | Kabel dan node jaringan |
| Projects | 04, planet, kapal | `04 // deployments`, distrik kota | Satu gedung per proyek, drone |
| Contact | Contact | `05 // open a connection` | Tanpa 3D, seperti sekarang |

- Perjalanan kamera, warp, parallax, dan game `/projects` dipertahankan; yang berganti isinya.
- Judul utama tetap jelas ("About Me", "Work Experience"). Gaya kode hanya di eyebrow,
  supaya recruiter non-teknis tetap paham.
- Fakta (bio, pengalaman, data proyek, JSON-LD) tidak berubah.
- ARA tetap ada, menjadi shell. Kata kunci lama tetap dikenali.

## 2. Bahasa visual

Token di `app/globals.css` (nilai awal; kontras teks wajib >= 4.5:1):

| Token | Sekarang | Usulan | Peran |
|---|---|---|---|
| `--background` | `0 0% 4%` | `230 35% 5%` | Biru malam |
| `--card` | `0 0% 6%` | `230 28% 8%` | Panel |
| `--border` | `0 0% 14%` | `225 22% 18%` | Garis panel |
| `--brand` | `253 55% 57%` | `56 100% 52%` | Kuning asam: CTA, fokus |
| `--brand-foreground` | `0 0% 98%` | `230 35% 5%` | Teks di atas kuning |
| `--signal` | `190 90% 60%` | `184 100% 50%` | Cyan: data, status, ARA |
| `--glitch` (baru) | – | `328 100% 58%` | Magenta: lampu 3D, hover glitch |
| `--radius` | `0.75rem` | `0.125rem` | Sudut tajam |

- **Aturan warna**: kuning = aksi, cyan = data, magenta = suasana. Tidak dipakai bertukar,
  supaya halaman tidak menjadi pelangi neon.
- **Font**: display Space Grotesk → Chakra Petch. Inter dan JetBrains Mono tetap.
- **Bentuk**: `.hud-frame` diubah menjadi panel sudut terpotong. Tombol `rounded-full` ikut bersudut.
- **Efek**: scanline tipis dan glitch singkat saat hover/masuk. Tidak ada efek berjalan terus
  di atas teks, kedipan maksimal 3x per detik, semuanya mati saat reduced motion.

## 3. Aset 3D dengan Sculta

Diuji dengan `sculta-3d@0.5.0` pada adegan meja kerja 8 part:

| Kebutuhan kode saat ini | Hasil |
|---|---|
| Nama node (`rig.node("Fan")`) | Terjaga |
| Nama material + emissive (`rig.pulse("ScreenGlow")`) | Terjaga |
| Pivot untuk part berputar | Terjaga lewat `pivot("center")` |
| Ukuran | 135 KB, 1.992 segitiga (22 KB jika di-gzip) |

Konsekuensi:
- Sculta membuat bentuk padat dengan warna rata, bukan permukaan bertekstur seperti planet HD
  sekarang. Gayanya **low-poly neon**; detail datang dari emissive dan bloom.
- Isi layar, jendela gedung, dan papan teks dibuat dari `CanvasTexture` di three.js
  (pola yang sudah dipakai label stasiun).
- Sculta berlisensi GPL-3.0. Dipakai hanya sebagai alat build lewat `npx` dengan versi dikunci;
  WASM-nya tidak masuk dependency atau bundle situs. Yang dikirim hanya `.glb`.

Struktur: `sculta/*.sculta` + `sculta/build.sh` → `public/models/`. Folder `blender/` dan
GLB lama dihapus setelah penggantinya terpasang.

**Landing (5)**: `workstation`, `ai-core`, `kiosk`, `server-aisle`, `drone`

**Distrik `/projects` (10)**:

| Proyek | Model sekarang | Gedung baru | Bagian bergerak |
|---|---|---|---|
| aprilio.dev | Stasiun | Menara utama | Cincin hologram |
| Devtools | Bengkel asteroid | Bengkel | Derek |
| LeadManager | Planet radar | Menara radar | Piringan radar |
| Bid Ocean | Planet laut | Gudang pelabuhan | Lampu suar |
| Silancar | Planet satelit | Pusat komando patroli | Drone pengitar, geofence |
| Keyles | Gerbang brankas | Brankas data | Cincin kunci |
| Sirius | Bintang | Menara AI core | Cincin agent |
| CMC | Stasiun kesehatan | Klinik | Bar data, denyut |
| Placeholder | Batu | Gedung kosong | Lampu rusak |
| Pengisi kota | Sabuk asteroid | Blok gedung (dibuat lewat kode, tanpa GLB) | – |

Drone pemain memakai `drone.glb` yang sama dengan landing.

**Budget**: landing <= 1,5 MB (sekarang 3,0 MB), distrik <= 1,1 MB (sekarang 1,1 MB).

## 4. Perubahan kode

| Area | Perubahan |
|---|---|
| `globals.css`, `tailwind.config.ts`, `layout.tsx` | Token, font, panel |
| `three/space-canvas.tsx` → `city-canvas.tsx` | Kabut, lampu, susunan adegan |
| `three/waypoints.ts`, `landing-models.ts` | Pose kamera dan model baru |
| `three/hero-ship.tsx` → `drone.tsx` | Logika trailing/banking dipertahankan |
| `three/starfield.tsx` → `rain.tsx` | Hujan; kepadatan dikurangi di perangkat sentuh |
| `three/atmosphere.tsx` | Dihapus, khusus planet |
| `three/neural-links.tsx` | Dipindah ke Skills sebagai jaringan |
| `three/camera-rig.tsx`, `bloom.tsx`, `warp*` | Mekanik tetap, hanya warna/tuning |
| `projects/world3d/*` | Model, lantai jalan, blok kota; fisika dan kontrol tetap |
| `hero`, `mission`, `about`, `skill`, `contact`, `navbar`, `command-bar` | Copy dan gaya |
| `projects/world-hud`, `minimap`, `project-grid`, detail panel | Copy dan gaya |

**Kode mati**: renderer Pixi (`projects/project-world.tsx` dan 7 file di `projects/world/`,
sekitar 1.960 baris) tidak di-import lagi. Dihapus bersama dependency `pixi.js` dalam commit
terpisah. `world/tuning.ts` tetap karena dipakai world 3D.

**Konstitusi**: perlu amandemen. Prinsip I menyebut violet sebagai satu-satunya aksen, dan bagian
teknologi menyebut Pixi. Keduanya diperbarui di fase 1 dan 5.

## 5. Fase

Setiap fase berakhir dengan situs yang tetap berjalan dan bisa di-review.

0. **Baseline**: pasang toolchain dan dependency, jalankan lint + build, ambil screenshot lama.
   Saat ini `node_modules` belum ada, `pnpm` tidak ada di PATH, dan Node aktif v26 (repo: 21.4.0).
1. **Fondasi visual**: token, font, panel, tombol, amandemen konstitusi.
2. **Hero sebagai bukti gaya**: pipeline Sculta, `workstation`, `drone`, hujan, copy hero.
   **Titik review: gaya disetujui dulu sebelum model lain dibuat.**
3. **Sisa landing**: tiga model, waypoint, copy semua section, ARA.
4. **Distrik projects**: sepuluh model, lingkungan kota, HUD, minimap.
5. **Penutup**: contact, metadata, hapus Blender/GLB lama/Pixi, perbarui README dan CLAUDE.md.

## 6. Kriteria selesai

- `pnpm lint` dan `pnpm build` bersih di setiap fase.
- Semua konten terbaca tanpa JavaScript, tanpa WebGL, dan dengan reduced motion.
- Dicek di lebar 375, 768, dan 1440 px; teks tetap terbaca di atas adegan 3D.
- Tidak ada sisa copy bertema antariksa di UI.
- Delapan proyek bisa ditemukan dan dibuka di game; daftar biasa tetap lengkap.
- Ukuran model sesuai budget di bagian 3.

## 7. Risiko

| Risiko | Penanganan |
|---|---|
| Low-poly terasa lebih murah dari planet HD | Titik review di fase 2 sebelum membuat 13 model lain |
| Neon mengganggu keterbacaan | Aturan warna, kabut gelap di belakang teks, cek kontras |
| Kota lebih berat dari ruang kosong | Instancing, kabut memotong jarak, tanpa bloom di perangkat sentuh |
| Sculta masih muda (0.5.0) | Versi dikunci dan GLB di-commit, jadi build situs tidak bergantung padanya |
