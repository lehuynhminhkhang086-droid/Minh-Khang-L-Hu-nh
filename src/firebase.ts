import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  QuickNote,
  StudyReport,
  StudyTask,
  StudyWorkspaceData,
  TimetableRow,
} from './types/study';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export async function ensureUserWorkspaceDoc(user: User, data: StudyWorkspaceData): Promise<void> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    const snap = await getDocFromServer(userRef).catch(() => null);
    const payload = {
      uid,
      email: (user.email || '').slice(0, 200),
      profileName: (data.settings.profileName || user.displayName || 'Bạn học').slice(0, 60),
      greetingText: (data.settings.greetingText || 'Chúc một ngày học tập nhẹ nhàng,').slice(0, 80),
      nameFont: data.settings.nameFont.slice(0, 60),
      uiFont: data.settings.uiFont.slice(0, 60),
      themeColor: data.settings.themeColor.slice(0, 20),
      themeSurface: data.settings.themeSurface.slice(0, 30),
      darkMode: data.settings.darkMode,
      autoSave: Boolean(data.settings.autoSave),
      ecoMode: Boolean(data.settings.ecoMode),
      soundEnabled: Boolean(data.settings.soundEnabled),
      soundVolume: Math.min(1, Math.max(0, Number(data.settings.soundVolume) || 0.45)),
      bellStyle: data.settings.bellStyle.slice(0, 30),
      streakCount: Math.max(0, Math.round(data.progress.streakCount)),
      longestStreak: Math.max(0, Math.round(data.progress.longestStreak)),
      lastStudyDate: (data.progress.lastStudyDate || '').slice(0, 20),
      totalStudyMinutes: Math.max(0, Math.round(data.progress.totalStudyMinutes)),
      pomodoroCount: Math.max(0, Math.round(data.progress.pomodoroCount)),
      points: Math.max(0, Math.round(data.progress.points)),
      unlockedAchievements: data.progress.unlockedAchievements.slice(0, 30),
      pomodoroConfig: {
        focusMinutes: Math.min(180, Math.max(1, Math.round(data.settings.pomodoroConfig.focusMinutes))),
        shortBreakMinutes: Math.min(60, Math.max(1, Math.round(data.settings.pomodoroConfig.shortBreakMinutes))),
        longBreakMinutes: Math.min(90, Math.max(1, Math.round(data.settings.pomodoroConfig.longBreakMinutes))),
      },
      updatedAt: serverTimestamp(),
    };

    if (!snap || !snap.exists()) {
      await setDoc(userRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        userRef,
        {
          ...payload,
          createdAt: snap.data()?.createdAt || serverTimestamp(),
        },
        { merge: false }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushFullWorkspaceToCloud(user: User, data: StudyWorkspaceData): Promise<void> {
  const uid = user.uid;
  await ensureUserWorkspaceDoc(user, data);

  try {
    const batch = writeBatch(db);
    // Sync up to 40 tasks, 25 notes, 20 timetable rows cleanly
    for (const task of data.tasks.slice(0, 40)) {
      const id = sanitizeId(task.id);
      const ref = doc(db, 'users', uid, 'tasks', id);
      batch.set(ref, {
        ownerId: uid,
        title: (task.title || 'Nhiệm vụ').slice(0, 200),
        subject: (task.subject || 'Chung').slice(0, 80),
        notes: (task.notes || '').slice(0, 1000),
        estimatedMinutes: Math.min(600, Math.max(1, Math.round(task.estimatedMinutes || 25))),
        scheduledTime: (task.scheduledTime || '').slice(0, 40),
        dueDate: (task.dueDate || '').slice(0, 30),
        priority: task.priority,
        status: task.status,
        orderIndex: Math.min(10000, Math.max(0, Math.round(task.orderIndex))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const note of data.notes.slice(0, 25)) {
      const id = sanitizeId(note.id);
      const ref = doc(db, 'users', uid, 'notes', id);
      batch.set(ref, {
        ownerId: uid,
        title: (note.title || '').slice(0, 120),
        content: (note.content || '').slice(0, 4000),
        color: (note.color || '#F3ECE0').slice(0, 20),
        pinned: Boolean(note.pinned),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const row of data.timetable.slice(0, 20)) {
      const id = sanitizeId(row.id);
      const ref = doc(db, 'users', uid, 'timetable', id);
      batch.set(ref, {
        ownerId: uid,
        rowIndex: Math.min(50, Math.max(0, Math.round(row.rowIndex))),
        timeLabel: (row.timeLabel || 'Tiết').slice(0, 60),
        cells: {
          mon: {
            subject: (row.cells.mon?.subject || '').slice(0, 80),
            room: (row.cells.mon?.room || '').slice(0, 40),
            color: (row.cells.mon?.color || 'none').slice(0, 20),
          },
          tue: {
            subject: (row.cells.tue?.subject || '').slice(0, 80),
            room: (row.cells.tue?.room || '').slice(0, 40),
            color: (row.cells.tue?.color || 'none').slice(0, 20),
          },
          wed: {
            subject: (row.cells.wed?.subject || '').slice(0, 80),
            room: (row.cells.wed?.room || '').slice(0, 40),
            color: (row.cells.wed?.color || 'none').slice(0, 20),
          },
          thu: {
            subject: (row.cells.thu?.subject || '').slice(0, 80),
            room: (row.cells.thu?.room || '').slice(0, 40),
            color: (row.cells.thu?.color || 'none').slice(0, 20),
          },
          fri: {
            subject: (row.cells.fri?.subject || '').slice(0, 80),
            room: (row.cells.fri?.room || '').slice(0, 40),
            color: (row.cells.fri?.color || 'none').slice(0, 20),
          },
          sat: {
            subject: (row.cells.sat?.subject || '').slice(0, 80),
            room: (row.cells.sat?.room || '').slice(0, 40),
            color: (row.cells.sat?.color || 'none').slice(0, 20),
          },
          sun: {
            subject: (row.cells.sun?.subject || '').slice(0, 80),
            room: (row.cells.sun?.room || '').slice(0, 40),
            color: (row.cells.sun?.color || 'none').slice(0, 20),
          },
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function deleteTaskFromCloud(uid: string, taskId: string): Promise<void> {
  const id = sanitizeId(taskId);
  const path = `users/${uid}/tasks/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteNoteFromCloud(uid: string, noteId: string): Promise<void> {
  const id = sanitizeId(noteId);
  const path = `users/${uid}/notes/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteTimetableRowFromCloud(uid: string, slotId: string): Promise<void> {
  const id = sanitizeId(slotId);
  const path = `users/${uid}/timetable/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'timetable', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveReportToCloud(uid: string, report: StudyReport): Promise<void> {
  const id = sanitizeId(report.id);
  const path = `users/${uid}/reports/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'reports', id), {
      ownerId: uid,
      rawText: report.rawText.slice(0, 5000),
      summary: report.summary.slice(0, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCloudHasData(uid: string): Promise<boolean> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'tasks'), where('ownerId', '==', uid), limit(1)));
    return !snap.empty;
  } catch {
    return false;
  }
}

export function subscribeWorkspaceRealtime(
  uid: string,
  callbacks: {
    onWorkspace: (partial: Partial<StudyWorkspaceData>) => void;
    onTasks: (tasks: StudyTask[]) => void;
    onNotes: (notes: QuickNote[]) => void;
    onTimetable: (rows: TimetableRow[]) => void;
  }
): () => void {
  const unsubs: (() => void)[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onWorkspace({
          settings: {
            profileName: d.profileName || 'Bạn học',
            greetingText: d.greetingText || 'Chúc một ngày học tập nhẹ nhàng,',
            nameFont: d.nameFont || 'Playfair Display',
            uiFont: d.uiFont || 'Be Vietnam Pro',
            themeColor: d.themeColor || '#2F5D50',
            themeSurface: d.themeSurface || 'warm-linen',
            darkMode: d.darkMode || 'auto',
            autoSave: typeof d.autoSave === 'boolean' ? d.autoSave : true,
            ecoMode: typeof d.ecoMode === 'boolean' ? d.ecoMode : false,
            soundEnabled: typeof d.soundEnabled === 'boolean' ? d.soundEnabled : true,
            soundVolume: typeof d.soundVolume === 'number' ? d.soundVolume : 0.45,
            bellStyle: d.bellStyle || 'soft-chime',
            storageMode: 'cloud',
            pomodoroConfig: d.pomodoroConfig || {
              focusMinutes: 25,
              shortBreakMinutes: 5,
              longBreakMinutes: 15,
            },
          },
          progress: {
            streakCount: d.streakCount ?? 0,
            longestStreak: d.longestStreak ?? 0,
            lastStudyDate: d.lastStudyDate ?? '',
            totalStudyMinutes: d.totalStudyMinutes ?? 0,
            pomodoroCount: d.pomodoroCount ?? 0,
            points: d.points ?? 0,
            unlockedAchievements: Array.isArray(d.unlockedAchievements) ? d.unlockedAchievements : [],
          },
        });
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'tasks'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: StudyTask[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: d.title || '',
            subject: d.subject || 'Chung',
            notes: d.notes || '',
            estimatedMinutes: d.estimatedMinutes || 25,
            scheduledTime: d.scheduledTime || '',
            dueDate: d.dueDate || '',
            priority: d.priority || 'medium',
            status: d.status || 'todo',
            orderIndex: d.orderIndex ?? 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });
        list.sort((a, b) => a.orderIndex - b.orderIndex);
        callbacks.onTasks(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid), limit(40)),
      (snap) => {
        const list: QuickNote[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: d.title || '',
            content: d.content || '',
            color: d.color || '#F3ECE0',
            pinned: Boolean(d.pinned),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });
        callbacks.onNotes(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/notes`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'timetable'), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        const list: TimetableRow[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            rowIndex: d.rowIndex ?? 0,
            timeLabel: d.timeLabel || 'Tiết',
            cells: d.cells,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });
        list.sort((a, b) => a.rowIndex - b.rowIndex);
        callbacks.onTimetable(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/timetable`);
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}
