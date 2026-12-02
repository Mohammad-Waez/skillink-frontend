"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAction } from "@/lib/hooks";
import type { ServiceRequest } from "@/lib/types";
import { Button, Field, Modal } from "./ui";

export function RequestModal({
  open,
  onClose,
  skillId,
  providerName,
  skillText,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  skillId: number;
  providerName: string;
  skillText: string;
  onCreated: (r: ServiceRequest) => void;
}) {
  const [description, setDescription] = useState("");
  const { busy, run } = useAction();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() => api.post<ServiceRequest>("/requests", { skillId, description: description.trim() }), "تم إرسال الطلب");
    if (r) {
      setDescription("");
      onCreated(r);
    }
  }

  return (
    <Modal
      open={open}
      title={`طلب خدمة من ${providerName}`}
      onClose={onClose}
      footer={
        <>
          <Button busy={busy} onClick={() => (document.getElementById("request-form") as HTMLFormElement | null)?.requestSubmit()}>
            إرسال الطلب
          </Button>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
        </>
      }
    >
      <p className="muted">المهارة: {skillText}</p>
      <form id="request-form" className="form" onSubmit={submit}>
        <Field label="ماذا تريد بالضبط؟" hint="سيرد المقدّم بعرض يحدد الساعات ومدة التسليم، ولا تُحجز ساعاتك قبل قبولك للعرض.">
          {(id) => (
            <textarea id={id} className="textarea" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="مثال: أريد شعاراً وهوية بصرية لمشروعي" />
          )}
        </Field>
      </form>
    </Modal>
  );
}
