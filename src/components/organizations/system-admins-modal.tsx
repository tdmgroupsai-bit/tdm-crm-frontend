import { useMemo, useState } from 'react'
import { Search, ShieldCheck, Users2 } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Toggle } from '@/components/ui/toggle'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useOrgPeopleForSuperAdmin, useSetSystemAdmin } from '@/hooks/queries/use-people'
import type { OrgPersonForSuperAdmin } from '@/types/access'

/**
 * Super Admin only: choose who in an organization is a system admin. A system
 * admin holds every permission across the organization, and the MD is told
 * about each change they make (no approval needed).
 */
export function SystemAdminsModal({
  organizationId,
  organizationName,
  onClose,
}: {
  organizationId: string
  organizationName: string
  onClose: () => void
}) {
  const { data: people = [], isLoading } = useOrgPeopleForSuperAdmin(organizationId)
  const setSystemAdmin = useSetSystemAdmin(organizationId)
  const [search, setSearch] = useState('')
  const [pending, setPending] = useState<{ person: OrgPersonForSuperAdmin; makeAdmin: boolean } | null>(null)

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return [...people]
      .filter((p) => !term || `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(term))
      .sort(
        (a, b) =>
          Number(b.isSystemAdmin) - Number(a.isSystemAdmin) ||
          (a.designation?.level ?? 99) - (b.designation?.level ?? 99) ||
          `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`),
      )
  }, [people, search])
  const adminCount = people.filter((p) => p.isSystemAdmin).length

  const name = (p: OrgPersonForSuperAdmin) => `${p.firstName} ${p.lastName}`

  return (
    <Modal
      open
      onClose={onClose}
      title="System admins"
      subtitle={`${organizationName} · ${adminCount} system admin${adminCount === 1 ? '' : 's'}`}
      size="lg"
    >
      <div className="flex flex-col gap-4">
        <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
          A system admin can do everything across the organization, like the MD. Their changes need no approval, but the
          MD is notified of each one.
        </p>
        <Input
          placeholder="Search by name or email…"
          leftIcon={<Search className="size-4" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {isLoading ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : visible.length === 0 ? (
          <EmptyState icon={Users2} title={search ? 'Nobody matches that search' : 'No people in this organization yet'} />
        ) : (
          <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto rounded-xl ring-1 ring-inset ring-slate-200">
            {visible.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
                    {name(p)}
                    {p.designation && <Badge>{p.designation.name}</Badge>}
                    {p.isSystemAdmin && (
                      <Badge variant="brand">
                        <ShieldCheck className="size-3" />
                        System admin
                      </Badge>
                    )}
                    {!p.isActive && <Badge variant="warning">Inactive</Badge>}
                  </p>
                  <p className="truncate text-xs text-slate-400">{p.email}</p>
                </div>
                <Toggle
                  checked={p.isSystemAdmin}
                  onChange={(makeAdmin) => setPending({ person: p, makeAdmin })}
                  disabled={setSystemAdmin.isPending || (!p.isActive && !p.isSystemAdmin)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        loading={setSystemAdmin.isPending}
        title={
          pending
            ? pending.makeAdmin
              ? `Make ${name(pending.person)} a system admin?`
              : `Remove ${name(pending.person)} as a system admin?`
            : ''
        }
        description={
          pending?.makeAdmin
            ? `They will be able to do everything in ${organizationName}. The MD is notified of the changes they make.`
            : 'They keep their designation and team, and lose organization-wide access.'
        }
        confirmLabel={pending?.makeAdmin ? 'Make system admin' : 'Remove'}
        variant={pending?.makeAdmin ? 'primary' : 'danger'}
        onConfirm={() =>
          pending &&
          setSystemAdmin.mutate(
            { userId: pending.person.id, isSystemAdmin: pending.makeAdmin },
            { onSuccess: () => setPending(null) },
          )
        }
      />
    </Modal>
  )
}
