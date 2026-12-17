// Pistes d'accompagnement et photos de partitions : gardées sur l'appareil (IndexedDB), jamais envoyées ni synchronisées.
import { audioDel, audioPut, lsGet, lsSet } from './storage';
import { uid } from './progress';

export type Doc = { id: string; name: string };

export const getTracks = (pid: string): Doc[] => lsGet<Doc[]>('tk:' + pid, []);
export const getTrackChoice = (pid: string, stepId: string): string => lsGet<string>('tkc:' + pid + ':' + stepId, '');
export const setTrackChoice = (pid: string, stepId: string, id: string): void => void lsSet('tkc:' + pid + ':' + stepId, id);

export async function addTrack(pid: string, file: File): Promise<Doc> {
  const id = 'tk' + uid();
  await audioPut(id, file);
  const d = { id, name: file.name.replace(/\.[^.]+$/, '') || 'Piste' };
  lsSet('tk:' + pid, [...getTracks(pid), d]);
  return d;
}
export async function removeTrack(pid: string, id: string): Promise<void> {
  lsSet('tk:' + pid, getTracks(pid).filter((t) => t.id !== id));
  await audioDel(id).catch(() => undefined);
}

export const getImages = (pid: string, stepId: string): Doc[] => lsGet<Doc[]>('im:' + pid + ':' + stepId, []);
export async function addImage(pid: string, stepId: string, file: File): Promise<Doc> {
  const id = 'im' + uid();
  await audioPut(id, file);
  const d = { id, name: file.name || 'Partition' };
  lsSet('im:' + pid + ':' + stepId, [...getImages(pid, stepId), d]);
  return d;
}
export async function removeImage(pid: string, stepId: string, id: string): Promise<void> {
  lsSet('im:' + pid + ':' + stepId, getImages(pid, stepId).filter((t) => t.id !== id));
  await audioDel(id).catch(() => undefined);
}
