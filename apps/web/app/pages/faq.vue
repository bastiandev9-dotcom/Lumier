<template>
  <div>
    <section class="page-hero" style="background: var(--black); color: #fff; padding: 80px 0; text-align: center">
      <div class="container">
        <h1 style="color: var(--gold); font-size: 2.5rem; letter-spacing: 3px">FAQ</h1>
        <p style="color: #ccc; margin-top: 10px">Pertanyaan yang sering diajukan</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div style="max-width: 860px; margin: 0 auto">
          <div class="faq-list">
            <div v-for="(faq, index) in faqs" :key="index" class="faq-item" style="background: #fff; border-radius: 12px; margin-bottom: 12px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,.06)">
              <button type="button" class="faq-q" style="width: 100%; text-align: left; padding: 20px 24px; background: none; border: none; cursor: pointer; font-size: 1rem; font-weight: 600; display: flex; justify-content: space-between; align-items: center; gap: 16px" @click="toggle(index)">
                {{ faq.q }}
                <i class="fas fa-chevron-down faq-icon" :style="{ transform: openIndex === index ? 'rotate(180deg)' : 'rotate(0)' }" />
              </button>
              <div v-show="openIndex === index" style="padding: 0 24px 20px; color: #555; line-height: 1.8">
                {{ faq.a }}
              </div>
            </div>
          </div>

          <div style="text-align: center; margin-top: 50px; padding: 40px; background: var(--black); border-radius: 16px; color: #fff">
            <h3 style="color: var(--gold); margin-bottom: 12px">Masih punya pertanyaan?</h3>
            <p style="color: #ccc; margin-bottom: 20px">Tim kami siap membantu Anda.</p>
            <NuxtLink to="/contact" class="btn">Hubungi Kami</NuxtLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
useSeoMeta({ title: 'FAQ - Lumiere Parfum', description: 'Pertanyaan yang sering diajukan.' });

const openIndex = ref<number | null>(0);
function toggle(index: number) {
  openIndex.value = openIndex.value === index ? null : index;
}

const faqs = [
  { q: 'Apakah parfum yang dijual 100% original?', a: 'Ya, semua produk 100% original dan bersumber langsung dari distributor resmi.' },
  { q: 'Berapa lama pengiriman setelah pembayaran?', a: 'Pesanan diproses maksimal 1x24 jam, estimasi pengiriman 2-5 hari kerja.' },
  { q: 'Metode pembayaran apa saja yang tersedia?', a: 'Transfer bank (BCA, BNI, Mandiri), COD, dan e-wallet.' },
  { q: 'Apakah bisa retur atau pengembalian produk?', a: 'Bisa dalam 7 hari setelah diterima, dengan syarat produk masih tersegel.' },
  { q: 'Bagaimana cara melacak pesanan?', a: 'Gunakan kode pesanan pada halaman Lacak Pesanan atau menu Pesanan Saya.' },
  { q: 'Apakah ada minimum pembelian?', a: 'Tidak ada minimum pembelian.' },
  { q: 'Bagaimana cara menggunakan kode promo?', a: 'Masukkan kode promo pada halaman checkout sebelum membuat pesanan.' },
  { q: 'Apakah parfum tersedia dalam berbagai ukuran?', a: 'Ya, sebagian besar produk tersedia dalam beberapa pilihan ukuran.' },
];
</script>
