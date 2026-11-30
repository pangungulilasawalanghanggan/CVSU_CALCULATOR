"use client";
import { useState, useEffect, useRef } from "react";
import { isSubject, isUnitsInput, MAX_SUBJECTS } from "../../lib/validation";
import { GWA_STORAGE_KEY, readSavedSubjects } from "../../lib/gwa-storage";
import { SubjectActions, SubjectEditor } from "../../components/SubjectActions";
import MobileGWAView from "../../components/MobileGWAView";
interface Subject {
    name: string;
    units: number;
    grade: number;
}
function formatGrade(g: number) {
    return g.toFixed(2);
}
export default function GWACalculatorPage() {
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const subjectsFromStorage = useRef<Subject[] | null>(null);
    const [name, setName] = useState("");
    const [units, setUnits] = useState("3");
    const [grade, setGrade] = useState(1.75);
    const [loaded, setLoaded] = useState(false);
    const [storageError, setStorageError] = useState("");
    const [canSave, setCanSave] = useState(false);
    const [formError, setFormError] = useState("");
    const [notice, setNotice] = useState("");
    const [mobileAddOpen, setMobileAddOpen] = useState(false);
    const [editing, setEditing] = useState<{
        index: number;
        subject: Subject;
    } | null>(null);
    const subjectList = useRef<HTMLDivElement>(null);
    const subjectScrollIdleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [subjectScrollIdle, setSubjectScrollIdle] = useState(true);
    const [listOverflows, setListOverflows] = useState(false);
    useEffect(() => () => {
        if (subjectScrollIdleTimer.current)
            clearTimeout(subjectScrollIdleTimer.current);
    }, []);
    function handleSubjectListScroll() {
        setSubjectScrollIdle(false);
        if (subjectScrollIdleTimer.current)
            clearTimeout(subjectScrollIdleTimer.current);
        subjectScrollIdleTimer.current = setTimeout(() => setSubjectScrollIdle(true), 2600);
    }
    useEffect(() => {
        const list = subjectList.current;
        if (!list) {
            setListOverflows(false);
            return;
        }
        const measure = () => setListOverflows(list.scrollHeight > list.clientHeight + 1);
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        if (list.firstElementChild)
            observer.observe(list.firstElementChild);
        measure();
        return () => observer.disconnect();
    }, [subjects]);
    useEffect(() => {
        const loadSubjects = () => {
            try {
                const saved = readSavedSubjects();
                subjectsFromStorage.current = saved;
                setSubjects(saved);
                setCanSave(true);
                setStorageError("");
            }
            catch {
                setCanSave(false);
                setStorageError("Saved subjects could not be loaded. Existing saved data has been preserved and automatic saving is paused. Export or repair this browser's saved data before continuing.");
            }
            setLoaded(true);
        };
        const onStorage = (event: StorageEvent) => {
            if (event.storageArea === localStorage && (event.key === GWA_STORAGE_KEY || event.key === null))
                loadSubjects();
        };
        loadSubjects();
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);
    useEffect(() => {
        if (!loaded || !canSave || subjects === subjectsFromStorage.current)
            return;
        try {
            localStorage.setItem(GWA_STORAGE_KEY, JSON.stringify(subjects));
        }
        catch {
            setCanSave(false);
            setStorageError("Your browser could not save these subjects. Automatic saving is paused. Keep a separate copy before closing this page.");
        }
    }, [subjects, loaded, canSave]);
    const [gwa, setGwa] = useState(0);
    const [honors, setHonors] = useState("");
    const [cppError, setCppError] = useState("");
    const [pending, setPending] = useState(false);
    const [retry, setRetry] = useState(0);
    const [authExpired, setAuthExpired] = useState(false);
    useEffect(() => {
        if (subjects.length === 0) {
            setGwa(0);
            setHonors("");
            setCppError("");
            setPending(false);
            return;
        }
        let cancelled = false;
        const controller = new AbortController();
        setPending(true);
        async function callCpp() {
            setCppError("");
            setAuthExpired(false);
            try {
                const res = await fetch("/api/gwa", {
                    signal: controller.signal,
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        subjects: subjects.map((s) => ({ grade: s.grade, units: s.units })),
                    }),
                });
                const data = await res.json();
                if (!res.ok) {
                    if (!cancelled) {
                        setAuthExpired(res.status === 401);
                        setCppError(res.status === 401 ? "Your session has expired. Please sign in again." : data.error || "Could not calculate right now. Please try again.");
                    }
                    return;
                }
                if (!cancelled) {
                    setGwa(Number(data.gwa));
                    setHonors(String(data.honors));
                }
            }
            catch (e) {
                if (!cancelled) {
                    setCppError("Could not calculate right now. Check your connection and try again.");
                }
            }
            finally {
                if (!cancelled)
                    setPending(false);
            }
        }
        callCpp();
        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [subjects, retry]);
    function addSubject() {
        setNotice("");
        if (!name.trim()) {
            setFormError("Enter a subject name first.");
            return;
        }
        if (!isUnitsInput(units) || !isSubject({ grade, units: Number(units) })) {
            setFormError("Choose a valid grade and enter units from 0 to 6.");
            return;
        }
        if (subjects.length >= MAX_SUBJECTS) {
            setFormError(`You can save up to ${MAX_SUBJECTS} subjects.`);
            return;
        }
        setFormError("");
        setNotice("Subject added.");
        setSubjects([
            ...subjects,
            {
                name: name.trim(),
                units: Number(units),
                grade: Number(grade),
            },
        ]);
        setName("");
        setUnits("3");
        setGrade(1.75);
        setMobileAddOpen(false);
    }
    function removeSubject(index: number) {
        setNotice("Subject removed.");
        setSubjects(current => current.filter((_, i) => i !== index));
    }
    function clearAll() {
        if (window.confirm("Clear all saved subjects from this browser?")) {
            setSubjects([]);
            setNotice("");
        }
    }
    const subjectForm = (prefix: string) => (<div className="card p-6 mb-6 gwa-form">
          <h2 className="text-lg font-bold text-forest-900 mb-4">Add a Subject</h2>
          {formError && <p role="alert" className="mb-3 text-sm text-red-700">{formError}</p>}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-3">
              <label htmlFor={prefix + "subject-name"} className="block text-sm font-medium text-ink mb-1.5">
                Subject name
              </label>
              <input id={prefix + "subject-name"} type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="DCIT 26 - Application Development and Emerging Technologies" onKeyDown={(e) => e.key === "Enter" && addSubject()}/>
            </div>
            <div>
              <label htmlFor={prefix + "subject-units"} className="block text-sm font-medium text-ink mb-1.5">
                Units
              </label>
              <input id={prefix + "subject-units"} type="text" inputMode="numeric" value={units} onChange={(e) => {
                  const value = e.target.value;
                  if (value === "" || isUnitsInput(value))
                      setUnits(value);
              }} className="input-field" placeholder="0–6"/>
            </div>
            <div>
              <label htmlFor={prefix + "subject-grade"} className="block text-sm font-medium text-ink mb-1.5">
                Final Grade
              </label>
              <select id={prefix + "subject-grade"} value={grade} onChange={(e) => setGrade(Number(e.target.value))} className="select-field">
                <option value={1.0}>1.00</option>
                <option value={1.25}>1.25</option>
                <option value={1.5}>1.50</option>
                <option value={1.75}>1.75</option>
                <option value={2.0}>2.00</option>
                <option value={2.25}>2.25</option>
                <option value={2.5}>2.50</option>
                <option value={2.75}>2.75</option>
                <option value={3.0}>3.00</option>
                <option value={4.0}>4.00</option>
                <option value={5.0}>5.00</option>
              </select>
            </div>
            <div className="flex items-end">
              <button type="button" onClick={addSubject} className="btn-primary w-full">
                Add subject
              </button>
            </div>
          </div>
        </div>);
    const gwaResult = !pending && !cppError && gwa > 0 && subjects.some(subject => subject.units > 0) ? formatGrade(gwa) : "—";
    const subjectsCard = (<div className="card p-6 mb-6 gwa-subjects">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-lg font-bold text-forest-900">
              Your Subjects{loaded ? " (" + subjects.length + ")" : ""}
            </h2>
            {subjects.length > 0 && (<button type="button" onClick={clearAll} className="min-h-11 shrink-0 px-1 text-sm font-semibold text-red-700 hover:underline">
                Clear all
              </button>)}
          </div>

          <div role="status" className="shrink-0">
            {notice && <p className="mb-3 rounded-lg border border-mint-200 bg-mint-50 px-3 py-2 text-sm font-semibold text-forest-900">{notice}</p>}
          </div>
          {subjects.length === 0 ? (<p className="text-sm text-ink-soft py-6 text-center">
              {loaded ? "No subjects yet. Add one to start computing your GWA." : "Loading saved subjects…"}
            </p>) : (<div ref={subjectList} className={`subject-list${subjects.length > 3 ? ` subject-list-scroll${subjectScrollIdle ? " subject-list-idle" : ""}` : ""}`} onScroll={subjects.length > 3 ? handleSubjectListScroll : undefined} role="region" aria-label="Saved subjects" tabIndex={0}>
              <table className="w-full text-sm">
                <colgroup><col style={{ width: "40%" }}/><col style={{ width: "18%" }}/><col style={{ width: "20%" }}/><col style={{ width: "22%" }}/></colgroup>
                <thead className="sticky top-0 z-10 bg-white">
                  <tr className="border-b border-mint-100 text-left text-xs font-bold uppercase tracking-wider text-ink-soft">
                    <th className="pb-3 pr-4">Subject</th>
                    <th className="pb-3 pr-4 text-center">Units</th>
                    <th className="pb-3 pr-4 text-center">Grade</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((s, i) => (<tr key={i} className="border-b border-mint-50 last:border-0">
                      <td className="py-3.5 pr-4 font-medium text-ink"><span className="line-clamp-2 break-words" title={s.name}>{s.name}</span></td>
                      <td className="py-3.5 pr-4 text-center text-ink-soft">{s.units}</td>
                      <td className="py-3.5 pr-4 text-center font-semibold text-forest-800">
                        {formatGrade(s.grade)}
                      </td>
                      <td className="py-3.5 text-right">
                        <SubjectActions name={s.name} onEdit={() => setEditing({ index: i, subject: s })} onRemove={() => removeSubject(i)}/>
                      </td>
                    </tr>))}
                </tbody>
              </table>
            </div>)}
          {listOverflows && <p className="subject-scroll-hint text-xs text-ink-soft">Scroll to view more subjects.</p>}
        </div>);
    const resultCard = (<div className="card p-7 sm:p-8 border-2 border-mint-100 gwa-result">
          <h2 className="font-bold text-forest-900 mb-4">GWA Result</h2>
          {cppError && (<div className="mb-4 text-sm text-red-700 bg-red-50 rounded-xl px-4 py-3">
              {cppError}
              {authExpired ? <a href="/login?next=%2Fgwa" className="mt-2 inline-block font-semibold underline">Sign in again</a> : <button type="button" onClick={() => setRetry(value => value + 1)} className="mt-2 font-semibold underline">Try again</button>}
            </div>)}

          <div className="flex flex-col sm:flex-row sm:items-end gap-6">
            <div>
              <p className="text-sm text-ink-soft">General Weighted Average</p>
              <p className="text-3xl font-extrabold text-forest-900 mt-1 tracking-tight">
                {gwaResult}
              </p>
            </div>
            {subjects.length > 0 && !pending && !cppError && (<div>
                <p className="text-sm text-ink-soft">Latin Honors Estimate</p>
                <p className={`mt-1.5 inline-block px-4 py-1.5 rounded-full text-sm font-bold ${honors === "No Latin Honors"
                ? "bg-gray-100 text-gray-600"
                : "bg-mint-50 text-forest-800"}`}>
                  {honors}
                </p>
              </div>)}
          </div>

          {subjects.length > 0 && (<div className="mt-5 pt-5 border-t border-mint-100 text-sm text-ink-soft">
              <p>
                Formula: GWA = Σ (grade × units) ÷ total units
              </p>
              <p className="mt-1">
                Total units:{" "}
                <span className="font-semibold text-ink">
                  {subjects.reduce((sum, s) => sum + s.units, 0)}
                </span>
              </p>
            </div>)}
        </div>);
    const honorsCard = (<div className="mt-6 card p-5 gwa-honors">
          <h2 className="font-bold text-forest-900 mb-3">Latin Honors Guide</h2>
          <ul className="text-sm text-ink-soft space-y-1.5">
            <li>
              <span className="font-semibold text-forest-800">Summa Cum Laude</span> — GWA ≤ 1.20
            </li>
            <li>
              <span className="font-semibold text-forest-800">Magna Cum Laude</span> — GWA ≤ 1.45
            </li>
            <li>
              <span className="font-semibold text-forest-800">Cum Laude</span> — GWA ≤ 1.75
            </li>
          </ul>
          <p className="mt-3 text-xs text-ink-soft">
            Any subject grade of 2.50 or worse rules out Latin honors, including grades in subjects worth 0 units.
            Confirm official eligibility with the Registrar.
          </p>
        </div>);
    const editor = editing && <SubjectEditor subject={editing.subject} onCancel={() => setEditing(null)} onSave={updated => {
            setSubjects(current => current.map((subject, index) => index === editing.index ? updated : subject));
            setNotice("Subject updated.");
            setEditing(null);
        }}/>;
    return <>
      <MobileGWAView
        result={gwaResult}
        honors={subjects.length && !cppError ? honors : ""}
        pending={pending}
        error={cppError}
        expired={authExpired}
        storageError={storageError}
        onRetry={() => setRetry(value => value + 1)}
        addOpen={mobileAddOpen}
        onAdd={() => setMobileAddOpen(true)}
        onCloseAdd={() => setMobileAddOpen(false)}
        subjectForm={subjectForm}
        subjectsCard={subjectsCard}
        resultCard={resultCard}
        honorsCard={honorsCard}
      />
      {editor}
    </>;
}
