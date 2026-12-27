"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

type Props = {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSave: () => Promise<void>;
  submit: string;
  size?: "small" | "medium" | "wide";
  tabs?: readonly string[];
  active?: number;
  onTab?: (index: number) => void;
  pending?: boolean;
  notice?: string;
};

export function AdminEditor({title, children, onClose, onSave, submit, size = "small", tabs, active = 0, onTab, pending, notice}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const locked = saving || pending;
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector<HTMLElement>(".editor-body input:not([type=hidden]):not([disabled]),.editor-body textarea")?.focus();
    return () => node.close();
  }, []);
  useEffect(() => {
    body.current?.scrollTo(0,0);
    dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
  },[active]);

  async function save() {
    if (locked) return;
    setSaving(true);
    setError("");
    try { await onSave(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save changes."); }
    finally { setSaving(false); }
  }

  return <dialog ref={dialog} className={"admin-editor editor-" + size} aria-labelledby={id}
    onCancel={event => {event.preventDefault(); if (!locked) onClose();}}
    onClick={event => {if (event.target === event.currentTarget && !locked) onClose();}}>
    <div className="editor-head">
      <h2 id={id}>{title}</h2>
      <button type="button" disabled={locked} className="a-icon-btn" aria-label="Close editor" onClick={onClose}><X size={19} /></button>
    </div>
    {tabs && <div className="editor-tabs" role="tablist" aria-label="Book sections">
      {tabs.map((tab,i) => <button type="button" key={tab} role="tab" aria-selected={active === i}
        id={id + "-tab-" + i} aria-controls={id + "-panel"} tabIndex={active === i ? 0 : -1}
        onClick={() => onTab?.(i)}
        onKeyDown={event => {
          if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length-1 :
            (i + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
          onTab?.(next);
          document.getElementById(id + "-tab-" + next)?.focus();
        }}>{tab}</button>)}
    </div>}
    <form onChange={() => setError("")} onSubmit={event => {event.preventDefault(); void save();}}>
      <div className="editor-body" ref={body} id={id + "-panel"} role={tabs ? "tabpanel" : undefined}
        aria-labelledby={tabs ? id + "-tab-" + active : undefined}>
        {children}
      </div>
      {(notice || error) && <div className="editor-error" role="alert">{notice || error}</div>}
      <div className="editor-foot">
        <button type="button" className="a-btn a-btn-outline" disabled={locked} onClick={onClose}>Cancel</button>
        <button className="a-btn a-btn-rose" type="submit" disabled={locked}>{saving ? "Saving…" : submit}</button>
      </div>
    </form>
  </dialog>;
}
