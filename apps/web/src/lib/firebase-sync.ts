"use client";

import { doc, getDoc, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "./firebase";

const SITE_DOC_COLLECTION = "vlearnin_platform";
const SITE_DOC_ID = "site_document";
const STATE_DOC_ID = "platform_state";

export async function loadSiteDocumentFromFirestore(): Promise<{
  draftJson?: any;
  publishedJson?: any;
  versionsJson?: any[];
} | null> {
  try {
    const snap = await getDoc(doc(db, SITE_DOC_COLLECTION, SITE_DOC_ID));
    if (!snap.exists()) return null;
    return snap.data() as any;
  } catch {
    return null;
  }
}

export async function saveSiteDocumentToFirestore(payload: {
  draftJson?: any;
  publishedJson?: any;
  versionsJson?: any[];
}): Promise<boolean> {
  try {
    await setDoc(
      doc(db, SITE_DOC_COLLECTION, SITE_DOC_ID),
      { ...payload, updatedAt: new Date().toISOString() },
      { merge: true },
    );
    return true;
  } catch {
    return false;
  }
}

export async function syncPlatformStateToFirestore(stateSnapshot: Record<string, any>): Promise<boolean> {
  try {
    await setDoc(
      doc(db, SITE_DOC_COLLECTION, STATE_DOC_ID),
      { ...stateSnapshot, syncedAt: new Date().toISOString() },
      { merge: true },
    );
    return true;
  } catch {
    return false;
  }
}

export async function loadPlatformStateFromFirestore(): Promise<Record<string, any> | null> {
  try {
    const snap = await getDoc(doc(db, SITE_DOC_COLLECTION, STATE_DOC_ID));
    if (!snap.exists()) return null;
    return snap.data() as Record<string, any>;
  } catch {
    return null;
  }
}

export async function uploadAssetToCloudStorage(
  file: File,
  folder = "media",
): Promise<string | null> {
  try {
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const storageRef = ref(storage, `vlearnin/${folder}/${safeName}`);
    await uploadBytes(storageRef, file, {
      contentType: file.type || "application/octet-stream",
    });
    return await getDownloadURL(storageRef);
  } catch {
    return null;
  }
}
