<template>
  <div>
    <SiteHeader />
    <main>
      <section class="user-section">
        <div class="container">
          <div class="user-layout">
            <AccountSidebar />
            <div class="user-content">
              <slot />
            </div>
          </div>
        </div>
      </section>
    </main>
    <SiteFooter />
  </div>
</template>

<script setup lang="ts">
</script>
