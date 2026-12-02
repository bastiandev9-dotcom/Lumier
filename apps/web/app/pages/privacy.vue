<template>
  <div>
    <section class="page-hero" style="background: var(--black); color: #fff; padding: 80px 0; text-align: center">
      <div class="container">
        <h1 style="color: var(--gold); font-size: 2.5rem; letter-spacing: 3px">KEBIJAKAN PRIVASI</h1>
        <p style="color: #ccc; margin-top: 10px">Komitmen kami terhadap privasi Anda</p>
      </div>
    </section>

    <section class="section">
      <div class="container" style="max-width: 860px">
        <div style="background: #fff; border-radius: 16px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,.06)">
          <h2 style="color: var(--gold); margin-bottom: 16px">Informasi yang Kami Kumpulkan</h2>
          <p style="color: #555; line-height: 1.8; margin-bottom: 16px">
            Kami mengumpulkan informasi yang Anda berikan saat mendaftar, membuat pesanan, atau menghubungi
            kami, seperti nama, email, nomor telepon, dan alamat pengiriman.
          </p>

          <h2 style="color: var(--gold); margin-bottom: 16px">Penggunaan Informasi</h2>
          <p style="color: #555; line-height: 1.8; margin-bottom: 16px">
            Informasi digunakan untuk memproses pesanan, mengirim pengiriman, memberikan dukungan pelanggan,
            dan meningkatkan layanan kami.
          </p>

          <h2 style="color: var(--gold); margin-bottom: 16px">Keamanan Data</h2>
          <p style="color: #555; line-height: 1.8; margin-bottom: 16px">
            Kami menerapkan langkah-langkah keamanan untuk melindungi data pribadi Anda dari akses yang tidak
            sah, perubahan, atau penghapusan.
          </p>

          <h2 style="color: var(--gold); margin-bottom: 16px">Hubungi Kami</h2>
          <p style="color: #555; line-height: 1.8">
            Jika Anda memiliki pertanyaan tentang kebijakan privasi ini, silakan hubungi kami melalui halaman
            <NuxtLink to="/contact" style="color: var(--gold)">kontak</NuxtLink>.
          </p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
useSeoMeta({ title: 'Kebijakan Privasi - Lumiere Parfum' });
</script>
