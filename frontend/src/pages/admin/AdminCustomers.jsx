import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import useAction from '../../hooks/useAction';
import { listUsers, setUserActive } from '../../api/adminApi';
import AsyncContent from '../../components/common/AsyncContent';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FilterBar from '../../components/admin/FilterBar';
import Pagination from '../../components/admin/Pagination';
import { actionButton, table, tableWrap, td, th } from '../../components/admin/table';
import { formatDate } from '../../utils/format';

const TABS = [
  { value: 'all', label: 'All customers' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Deactivated' },
];

export default function AdminCustomers() {
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const { busyKey, run } = useAction();
  const users = useFetch(() => listUsers({ page, search: search || undefined, active: tab === 'all' ? undefined : tab }), [tab, search, page]);

  async function confirmChange() {
    const nextActive = !target.isActive;
    const { ok } = await run(target._id, () => setUserActive(target._id, nextActive), nextActive ? 'Customer activated.' : 'Customer deactivated.');
    if (ok) users.reload();
    setTarget(null);
  }

  return (
    <>
      <AdminPageHeader title="Customers" description="Deactivated customers cannot log in, and any open sessions end immediately. Sample reviewer accounts are not listed." />
      <FilterBar tabs={TABS} value={tab} onTabChange={(v) => { setTab(v); setPage(1); }} searchPlaceholder="Search name, email, or phone" onSearch={(v) => { setSearch(v); setPage(1); }} />

      <AsyncContent loading={users.loading} error={users.error} onRetry={users.reload}
        isEmpty={users.data?.items.length === 0} empty={{ title: 'No customers found', message: 'Customers appear here after they register.' }}>
        <div className={tableWrap}>
          <table className={table}>
            <thead><tr><th className={th}>Name</th><th className={th}>Email</th><th className={th}>Phone</th><th className={th}>Joined</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
            <tbody>
              {users.data?.items.map((u) => (
                <tr key={u._id}>
                  <td className={`${td} font-medium`}>{u.name}</td>
                  <td className={td}>{u.email}</td>
                  <td className={td}>{u.phone}</td>
                  <td className={td}>{formatDate(u.createdAt)}</td>
                  <td className={td}><span className={u.isActive ? 'text-leaf' : 'text-chili'}>{u.isActive ? 'Active' : 'Deactivated'}</span></td>
                  <td className={td}>
                    <button type="button" className={`${actionButton} ${u.isActive ? 'text-chili' : ''}`} onClick={() => setTarget(u)}>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={users.data?.page} pages={users.data?.pages} total={users.data?.total} onChange={setPage} />
      </AsyncContent>

      <ConfirmDialog open={Boolean(target)} title={target?.isActive ? 'Deactivate this customer?' : 'Activate this customer?'}
        confirmLabel={target?.isActive ? 'Deactivate' : 'Activate'} danger={target?.isActive} busy={busyKey === target?._id}
        onClose={() => setTarget(null)} onConfirm={confirmChange}>
        {target && (target.isActive
          ? `${target.name} will be logged out and will not be able to log in. Their bookings and orders are kept.`
          : `${target.name} will be able to log in again.`)}
      </ConfirmDialog>
    </>
  );
}
