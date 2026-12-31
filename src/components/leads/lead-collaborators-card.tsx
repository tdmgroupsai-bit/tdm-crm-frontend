import { useMemo, useState } from 'react'
import { Handshake, Plus, X } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field } from '@/components/ui/input'
import { Select, Textarea } from '@/components/ui/select'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { usePeopleDirectory } from '@/hooks/queries/use-people'
import { useAddLeadCollaborator, useRemoveLeadCollaborator } from '@/hooks/queries/use-leads'
import { formatDate } from '@/lib/utils'
import type { LeadCollaborator } from '@/types/access'
import type { LeadWithActivity } from '@/types'

/**
 * People from outside the lead owner's team who help on it. They can see and
 * work on the lead, but the conversion stays credited to its owner.
 */
export function LeadCollaboratorsCard({ lead, canChange }: { lead: LeadWithActivity; canChange: boolean }) {
  const collaborators = lead.collaborators ?? []
  const [addOpen, setAddOpen] = useState(false)
  const [removing, setRemoving] = useState<LeadCollaborator | null>(null)
  const remove = useRemoveLeadCollaborator(lead.id)

  if (!canChange && collaborators.length === 0) return null

  return (
    <Card>
      <CardHeader
        title="Collaborators"
        subtitle="Helping on this lead — no conversion credit"
        action={
          canChange && (
            <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
              <Plus className="size-4" />
              Add collaborator
            </Button>
          )
        }
      />
      <CardBody>
        {collaborators.length === 0 ? (
          <p className="text-sm text-slate-400">
            Nobody else is helping on this lead. Add someone from another team when they’re working it with you.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {collaborators.map((c) => (
              <li
                key={c.userId}
                className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-inset ring-slate-200"
                title={`Added by ${c.addedBy.name} on ${formatDate(c.createdAt)}`}
              >
                <Handshake className="mt-0.5 size-4 shrink-0 text-brand-500" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-700">
                    {c.name}
                    {c.designationName && <span className="font-normal text-slate-400"> · {c.designationName}</span>}
                  </p>
                  {c.note && <p className="max-w-xs text-xs text-slate-500">{c.note}</p>}
                  <p className="text-[11px] text-slate-400">Helping — no conversion credit</p>
                </div>
                {canChange && (
                  <button
                    type="button"
                    onClick={() => setRemoving(c)}
                    className="-mr-1 rounded-md p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                    title={`Remove ${c.name}`}
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardBody>

      {addOpen && <AddCollaboratorModal lead={lead} onClose={() => setAddOpen(false)} />}
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing.userId, { onSuccess: () => setRemoving(null) })}
        loading={remove.isPending}
        title={`Remove ${removing?.name ?? 'this collaborator'}?`}
        description="They will no longer be able to work on this lead unless it is in their own team."
        confirmLabel="Remove"
        variant="danger"
      />
    </Card>
  )
}

function AddCollaboratorModal({ lead, onClose }: { lead: LeadWithActivity; onClose: () => void }) {
  const { data: people = [], isLoading } = usePeopleDirectory()
  const add = useAddLeadCollaborator(lead.id)
  const [userId, setUserId] = useState('')
  const [note, setNote] = useState('')

  // Everyone but the owner and those already helping, most senior designation first.
  const groups = useMemo(() => {
    const taken = new Set([lead.assignedToId, ...(lead.collaborators ?? []).map((c) => c.userId)])
    const byLevel = new Map<number, { label: string; people: typeof people }>()
    for (const p of people) {
      if (taken.has(p.id)) continue
      const level = p.designation?.level ?? Number.MAX_SAFE_INTEGER
      const group = byLevel.get(level) ?? { label: p.designation?.name ?? 'No designation', people: [] }
      group.people.push(p)
      byLevel.set(level, group)
    }
    return [...byLevel.entries()]
      .sort(([a], [b]) => a - b)
      .map(([, g]) => ({ ...g, people: [...g.people].sort((a, b) => a.fullName.localeCompare(b.fullName)) }))
  }, [people, lead.assignedToId, lead.collaborators])

  const submit = () =>
    add.mutate({ userId, note: note.trim() || undefined }, { onSuccess: onClose })

  return (
    <Modal open onClose={onClose} title="Add a collaborator" subtitle="They can work on this lead; the conversion stays with its owner.">
      <div className="flex flex-col gap-4">
        <Field label="Person" required>
          <Select value={userId} onChange={(e) => setUserId(e.target.value)} disabled={isLoading}>
            <option value="">{isLoading ? 'Loading people…' : 'Choose someone'}</option>
            {groups.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                    {p.segmentName ? ` — ${p.segmentName}` : p.regionName ? ` — ${p.regionName}` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        </Field>
        <Field label="Note" hint="Optional — what they’re helping with.">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="min-h-20" />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!userId} loading={add.isPending}>
            Add collaborator
          </Button>
        </div>
      </div>
    </Modal>
  )
}
