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

const CLOUDINARY_CLOUD_NAME = 'YOUR_CLOUD_NAME';
const CLOUDINARY_UPLOAD_PRESET = 'YOUR_UPLOAD_PRESET';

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

function isCloudinaryConfigured(): boolean {
  return (
    Boolean(CLOUDINARY_CLOUD_NAME) &&
    CLOUDINARY_CLOUD_NAME !== 'YOUR_CLOUD_NAME' &&
    Boolean(CLOUDINARY_UPLOAD_PRESET) &&
    CLOUDINARY_UPLOAD_PRESET !== 'YOUR_UPLOAD_PRESET'
  );
}

async function uploadToCloudinary(dataUrl: string, folder: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', dataUrl);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error(`Cloudinary upload failed (${response.status})`);
  }

  const result = await response.json();
  return (result.secure_url as string) || dataUrl;
}

async function resolvePhotosForFirestore(
  workspaceCode: string,
  entryId: string,
  photos: string[]
): Promise<string[]> {
  const limited = photos.slice(0, 2);
  const folder = `entrypro/${workspaceCode}/${entryId}`;

  const resolved = await Promise.all(
    limited.map(async (photo) => {
      const trimmed = typeof photo === 'string' ? photo.trim() : '';
      if (!trimmed) return '';

      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return trimmed;
      }

      if (trimmed.startsWith('data:image/')) {
        if (isCloudinaryConfigured()) {
          try {
            return await uploadToCloudinary(trimmed, folder);
          } catch (error) {
            console.warn('Cloudinary upload skipped, falling back to inline data:', error);
          }
        }
        // Firestore document limit is 1MB; keep inline image only if reasonably sized
        if (trimmed.length < 750_000) {
          return trimmed;
        }
        return '';
      }

      return trimmed;
    })
  );

  return resolved.filter(Boolean);
}

export async function syncEntryToCloud(
  workspaceCode: string,
  entry: EquipmentEntry
): Promise<EquipmentEntry> {
  const cleanCode = workspaceCode.trim().toUpperCase();
  if (!cleanCode) return entry;

  const rawPhotos = Array.isArray(entry.photos) ? entry.photos : [];
  const cloudPhotos = await resolvePhotosForFirestore(cleanCode, entry.id, rawPhotos);

  const safeEntry = removeUndefinedDeep({
    ...entry,
    notes: entry.notes ?? '',
    photos: cloudPhotos,
  });

  const docRef = doc(db, 'workspaces', cleanCode, 'entries', entry.id);
  await setDoc(docRef, safeEntry, { merge: true });
  return safeEntry;
}

export async function deleteEntryFromCloud(workspaceCode: string, entryId: string) {
  const cleanCode = workspaceCode.trim().toUpperCase();
  if (!cleanCode) return;

  const docRef = doc(db, 'workspaces', cleanCode, 'entries', entryId);
  await deleteDoc(docRef);
}
