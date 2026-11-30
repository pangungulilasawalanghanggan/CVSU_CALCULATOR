import { isSavedSubjects } from "./validation";

export const GWA_STORAGE_KEY = "cvsu-local-demo-gwa-subjects";

export function readSavedSubjects() {
    const saved = localStorage.getItem(GWA_STORAGE_KEY);
    if (saved === null)
        return [];

    const subjects: unknown = JSON.parse(saved);
    if (!isSavedSubjects(subjects))
        throw new Error("Invalid saved subjects");

    return subjects;
}
