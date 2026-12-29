// The cooking diary as the screens see it (bb-diary): saved on the device, in the backup and in the cloud copy.
import { Persisted, KEYS } from "./store.svelte";
import { cleanDiary, cooked, mark, uncook, type Cooked, type Mark } from "./diary";
import { iso } from "./week";

export const diary = new Persisted<Cooked[]>(KEYS.diary, []);
diary.v = cleanDiary(diary.v);
export const today = () => iso(new Date());
export const cookedNow = (ids: string[]) => diary.set(ids.reduce((l, id) => cooked(l, id, today()), diary.v));
export const cookedOn = (id: string, d = today()) => diary.v.some((e) => e.k === id && e.d === d);
export const forget = (id: string, d = today()) => diary.set(uncook(diary.v, id, d));
export const markDish = (id: string, m: Mark, d = today()) => diary.set(mark(diary.v, id, m, d));
