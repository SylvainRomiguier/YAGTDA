import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

export interface TicketFilters {
  q: string;
  assigneeId: string | null;
  epicId: string | null;
  status: string | null;
}

const EMPTY: TicketFilters = { q: '', assigneeId: null, epicId: null, status: null };

/** Filters live in the URL (?q=&assignee=&epic=&status=) so views are shareable. */
export function useTicketFilters() {
  const route = useRoute();
  const router = useRouter();

  const filters = ref<TicketFilters>({
    q: typeof route.query.q === 'string' ? route.query.q : '',
    assigneeId: typeof route.query.assignee === 'string' ? route.query.assignee : null,
    epicId: typeof route.query.epic === 'string' ? route.query.epic : null,
    status: typeof route.query.status === 'string' ? route.query.status : null,
  });

  function syncToUrl(next: TicketFilters): void {
    const query: Record<string, string> = {};
    if (next.q) query.q = next.q;
    if (next.assigneeId) query.assignee = next.assigneeId;
    if (next.epicId) query.epic = next.epicId;
    if (next.status) query.status = next.status;
    void router.replace({ query });
  }

  watch(filters, (next) => syncToUrl(next), { deep: true });

  const active = computed(
    () => Boolean(filters.value.q || filters.value.assigneeId || filters.value.epicId || filters.value.status),
  );

  function reset(): void {
    filters.value = { ...EMPTY };
  }

  function matches(ticket: { title: string; assigneeId: string | null; epicId: string | null; status: string }): boolean {
    const f = filters.value;
    if (f.q && !ticket.title.toLowerCase().includes(f.q.toLowerCase())) return false;
    if (f.assigneeId && ticket.assigneeId !== f.assigneeId) return false;
    if (f.epicId && ticket.epicId !== f.epicId) return false;
    if (f.status && ticket.status !== f.status) return false;
    return true;
  }

  return { filters, active, reset, matches };
}
