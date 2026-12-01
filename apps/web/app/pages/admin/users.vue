<template>
  <div>
    <div class="content-header">
      <h2>Kelola User</h2>
      <p>Atur role dan status akun.</p>
    </div>

    <form class="admin-toolbar" @submit.prevent="search">
      <input v-model="q" type="text" placeholder="Cari nama / email" />
      <select v-model="role" @change="search">
        <option value="">Semua Role</option>
        <option value="customer">Customer</option>
        <option value="admin">Admin</option>
      </select>
      <select v-model="status" @change="search">
        <option value="">Semua Status</option>
        <option value="aktif">Aktif</option>
        <option value="nonaktif">Nonaktif</option>
        <option value="diblokir">Diblokir</option>
      </select>
      <button type="submit" class="btn">Cari</button>
    </form>

    <div class="admin-card">
      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nama</th>
              <th>Email</th>
              <th>Telepon</th>
              <th>Order</th>
              <th>Role</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.userId">
              <td>#{{ user.userId }}</td>
              <td><strong>{{ user.nama }}</strong></td>
              <td>{{ user.email }}</td>
              <td>{{ user.telepon || '-' }}</td>
              <td>{{ user.orderCount }}</td>
              <td>
                <select :value="user.role" @change="updateRole(user.userId, $event)">
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </td>
              <td>
                <select :value="user.status" @change="updateStatus(user.userId, $event)">
                  <option value="aktif">Aktif</option>
                  <option value="nonaktif">Nonaktif</option>
                  <option value="diblokir">Diblokir</option>
                </select>
              </td>
              <td>
                <button
                  type="button"
                  class="btn-icon btn-delete"
                  @click="remove(user.userId)"
                >
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
            <tr v-if="users.length === 0">
              <td colspan="8" style="text-align: center">Tidak ada user.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pagination :pagination="pagination" />
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' });

const route = useRoute();
const router = useRouter();
const q = ref(typeof route.query.q === 'string' ? route.query.q : '');
const role = ref(typeof route.query.role === 'string' ? route.query.role : '');
const status = ref(typeof route.query.status === 'string' ? route.query.status : '');

const query = computed(() => ({
  q: q.value || undefined,
  role: role.value || undefined,
  status: status.value || undefined,
  page: typeof route.query.page === 'string' ? route.query.page : '1',
  limit: '10',
}));

const { data, refresh } = await useFetch('/api/admin/users', { query });
const users = computed<any[]>(() => data.value?.users ?? []);
const pagination = computed(() => data.value?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 0 });

function search() {
  router.push({ query: { ...route.query, q: q.value || undefined, role: role.value || undefined, status: status.value || undefined, page: 1 } });
}

async function updateRole(userId: number, event: Event) {
  const roleValue = (event.target as HTMLSelectElement).value;
  try {
    await useApi()(`/admin/users/${userId}`, { method: 'PATCH', body: { role: roleValue } });
    await refresh();
  } catch (error: any) {
    alert(error?.data?.error || 'Gagal mengubah role.');
  }
}

async function updateStatus(userId: number, event: Event) {
  const statusValue = (event.target as HTMLSelectElement).value;
  try {
    await useApi()(`/admin/users/${userId}`, { method: 'PATCH', body: { status: statusValue } });
    await refresh();
  } catch (error: any) {
    alert(error?.data?.error || 'Gagal mengubah status.');
  }
}

async function remove(userId: number) {
  if (!confirm('Hapus user ini?')) return;
  try {
    await useApi()(`/admin/users/${userId}`, { method: 'DELETE' });
    await refresh();
  } catch (error: any) {
    alert(error?.data?.error || 'Gagal menghapus user.');
  }
}
</script>
