# Keputusan Arsitektur

## Pelapisan (Layering)

```
adapter/handlers/rest   parsing, delegasi, membentuk respons
domain/usecases         orkestrasi dan aturan bisnis
domain/services         aturan murni (normalisasi status)
domain/ports            antarmuka yang dibutuhkan domain
adapter/repository/db   implementasi Drizzle (MySQL)
infrastructure          server, config, middleware, logging, composition root
```

Usecase menerima `Actor` dan input bertipe, bukan request Express, sehingga domain tidak bergantung pada transport dan setiap aturan bisa diuji unit dengan repository palsu. `infrastructure/rest/index.ts` adalah satu-satunya file yang mengetahui baik port maupun implementasi konkretnya — termasuk override untuk test.

## Di mana refresh token disimpan, dan mengapa

Refresh token adalah string acak opaque 48-byte yang disimpan di MySQL sebagai digest SHA-256, tidak pernah dalam bentuk plaintext. Menyimpannya di database membuatnya bertahan setelah restart dan membuat logout menjadi pencabutan yang nyata. Setiap token termasuk dalam `family` rotasi: `/api/auth/refresh` menerbitkan token baru dan menandai yang lama sebagai rotated; token yang sudah di-rotate jika dipakai lagi terdeteksi sebagai reuse dan seluruh family dicabut.

Access token adalah JWT bertanda tangan dengan masa hidup 15 menit — verifikasi tanpa round-trip database. Harganya: pencabutan tidak instan sampai access token kedaluwarsa.

## Ownership, bukan RBAC

Setiap query tugas selalu menyertakan `user_id = :actorId`. Task milik user lain dibalas `404 NOT_FOUND`, bukan `403`, supaya keberadaan data user lain tidak terungkap.

## Soft delete

`DELETE /api/tasks/:id` menulis `deleted_at` tanpa menghapus baris. List/stats mengecualikan baris yang sudah soft-delete, sehingga riwayat tetap tersedia untuk audit di kemudian hari tanpa mengubah kontrak API.

## Rate limiting

Sliding-window in-memory per user/IP. Cukup untuk single-instance coding test; di produksi diganti Redis agar kuota konsisten antar replica.

## Response envelope & i18n

Semua respons lewat `res.rest.*` sehingga envelope seragam. Pesan error adalah key i18n (`AUTH.INVALID_CREDENTIALS`) yang diterjemahkan di middleware berdasarkan `Accept-Language` (`en`/`id`). Kode mesin (`code`) tetap stabil agar klien bisa branch tanpa parsing teks.

## Validasi

Zod memvalidasi input di batas sistem (`parseOrThrow` → `422` + `details.issues[]`). Aturan bisnis (ownership, soft-delete) tinggal di usecase.
