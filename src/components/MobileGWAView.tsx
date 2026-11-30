"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
interface Props {
    result: string;
    honors: string;
    pending: boolean;
    error: string;
    expired: boolean;
    storageError: string;
    onRetry: () => void;
    addOpen: boolean;
    onAdd: () => void;
    onCloseAdd: () => void;
    subjectForm: (prefix: string) => ReactNode;
    subjectsCard: ReactNode;
    resultCard: ReactNode;
    honorsCard: ReactNode;
}
export default function MobileGWAView(props: Props) {
    const addDialog = useRef<HTMLDialogElement>(null);
    const honorsDialog = useRef<HTMLDialogElement>(null);
    const [honorsOpen, setHonorsOpen] = useState(false);
    useEffect(() => { if (props.addOpen)
        addDialog.current?.showModal();
    else
        addDialog.current?.close(); }, [props.addOpen]);
    useEffect(() => { if (honorsOpen)
        honorsDialog.current?.showModal();
    else
        honorsDialog.current?.close(); }, [honorsOpen]);
    useEffect(() => {
        if (!props.addOpen && !honorsOpen)
            return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = previous; };
    }, [props.addOpen, honorsOpen]);
    return <div className="hero-wash">
    <div className="mx-auto gwa-content">
      <div className="mb-8 gwa-heading workspace-heading">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0"><p className="section-label">Multiple Subjects</p><h1 className="font-extrabold text-forest-900 tracking-tight">GWA Calculator</h1></div>
        <button type="button" onClick={props.onAdd} className="btn-primary btn-sm gwa-mobile-add-trigger min-h-11 shrink-0" aria-label="Add subject">+ Add</button>
      </div>
      
      </div>
      {props.storageError && <p role="alert" className="mb-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 gwa-storage">{props.storageError}</p>}
      <div className="gwa-inline-add">{props.subjectForm("")}</div>
      {props.subjectsCard}
      <div className="gwa-desktop-details">{props.resultCard}{props.honorsCard}</div>
      <section className="card gwa-mobile-summary" aria-label="GWA result summary">
        <div className="grid grid-cols-2 items-start gap-3">
          <div><p className="text-xs text-ink-soft">Your GWA</p><p className="mt-1 text-3xl font-extrabold text-forest-900">{props.result}</p></div>
          <div>
            <button type="button" onClick={() => setHonorsOpen(true)} className="inline-flex min-h-11 items-center text-left text-xs font-medium text-forest-800 underline decoration-dotted underline-offset-4" aria-label="View Latin honors guide">
              Latin Honors Estimate ⓘ
            </button>
            <p className="text-sm font-semibold text-forest-900">{props.pending ? "Calculating…" : props.honors || "—"}</p>
          </div>
        </div>
        {props.error && <div role="alert" className="mt-2 text-xs text-red-700">{props.error} {props.expired ? <a href="/login?next=%2Fgwa" className="font-semibold underline">Sign in again</a> : <button type="button" onClick={props.onRetry} className="font-semibold underline">Try again</button>}</div>}
      </section>
      <p className="gwa-mobile-note text-center text-xs text-ink-soft">Saved in this browser, including after sign-out.</p>
    </div>
    <dialog ref={addDialog} onClose={props.onCloseAdd} aria-label="Add a subject" className="gwa-mobile-add m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl border border-mint-100 bg-white p-5 text-ink shadow-2xl backdrop:bg-black/40">
      <button type="button" onClick={() => addDialog.current?.close()} aria-label="Close add subject" className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-lg text-ink-soft hover:bg-mint-50">✕</button>
      {props.addOpen && props.subjectForm("dialog-")}
    </dialog>
    <dialog ref={honorsDialog} onClose={() => setHonorsOpen(false)} aria-label="Latin honors guide" className="gwa-mobile-honors m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl border border-mint-100 bg-white p-5 text-ink shadow-2xl backdrop:bg-black/40">
      <button type="button" onClick={() => honorsDialog.current?.close()} aria-label="Close honors guide" className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-lg text-ink-soft hover:bg-mint-50">✕</button>
      {props.honorsCard}
    </dialog>
  </div>;
}
