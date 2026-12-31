import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/input'
import { Textarea } from '@/components/ui/select'
import { useRequestLeadTakeover } from '@/hooks/queries/use-people'

/** An SRM / RM asks their RSH to move a lead from someone in their team to themselves. */
export function RequestTakeoverModal({
  leadId,
  ownerName,
  onClose,
}: {
  leadId: string
  ownerName: string | null
  onClose: () => void
}) {
  const request = useRequestLeadTakeover()
  const [reason, setReason] = useState('')

  return (
    <Modal
      open
      onClose={onClose}
      title="Request takeover"
      subtitle={`The lead moves to you from ${ownerName ?? 'its owner'} once your RSH approves.`}
    >
      <div className="flex flex-col gap-4">
        <Field label="Reason" hint="Optional — helps the approver decide.">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={1000}
            placeholder="e.g. The customer asked for me, or the lead has gone quiet"
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={request.isPending}
            onClick={() => request.mutate({ leadId, reason: reason.trim() || undefined }, { onSuccess: onClose })}
          >
            Send request
          </Button>
        </div>
      </div>
    </Modal>
  )
}
