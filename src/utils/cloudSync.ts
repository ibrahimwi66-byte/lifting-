import { initializeApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import { EquipmentEntry } from '../types/register';

const firebaseConfig = {
  apiKey: 'AIzaSyB6bbAhlukrwaBeLZGDwdlndGvXkyyMxMA',
  authDomain: 'lifting-syn.firebaseapp.com',
  projectId: 'lifting-syn',
  storageBucket: 'lifting-syn.firebasestorage.app',
  messagingSenderId: '936261476803',
  appId: '1:936261476803:web:5292c3823dc563e95fdd76',
  measurementId: 'G-N59GWHXYMM',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export function subscribeToWorkspaceEntries(
  workspaceCode: string,
  onData: (entries: EquipmentEntry[]) => void
) {
  const cleanCode = workspaceCode.trim().toUpperCase();
  if (!cleanCode) return () => {};

  const colRef = collection(db, 'workspaces', cleanCode, 'entries');
  return onSnapshot(colRef, (snapshot) => {
    const items: EquipmentEntry[] = [];
    snapshot.forEach((docSnap) => {
      items.push(docSnap.data() as EquipmentEntry);
    });
    items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    onData(items);
  });
}

function removeUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => removeUndefinedDeep(item)) as unknown as T;
  }

  if (value !== null && typeof value === 'object') {
    const cleanedEntries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, removeUndefinedDeep(v)]);
    return Object.fromEntries(cleanedEntries) as T;
  }

  return value;
}

export async function syncEntryToCloud(workspaceCode: string, entry: EquipmentEntry) {
  const cleanCode = workspaceCode.trim().toUpperCase();
  if (!cleanCode) return;

  const safeEntry = removeUndefinedDeep({
    ...entry,
    notes: entry.notes ?? '',
    photos: Array.isArray(entry.photos) ? entry.photos.slice(0, 2) : [],
  });

  const docRef = doc(db, 'workspaces', cleanCode, 'entries', entry.id);
  await setDoc(docRef, safeEntry, { merge: true });
}

export async function deleteEntryFromCloud(workspaceCode: string, entryId: string) {
  const cleanCode = workspaceCode.trim().toUpperCase();
  if (!cleanCode) return;

  const docRef = doc(db, 'workspaces', cleanCode, 'entries', entryId);
  await deleteDoc(docRef);
}
