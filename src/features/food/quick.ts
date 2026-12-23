import { addEntries } from '../../core/actions';
import { slotFor } from '../../core/dates';
import { allFoods, snapOf } from '../../core/match';
import { act, clock, useStore } from '../../core/store';

/** One-tap log of a single portion, right now. */
export const quickLog = (foodId: string) => {
  const f = allFoods(useStore.getState().diary).find((x) => x.id === foodId);
  if (!f) return;
  const { date, time } = clock();
  act((d) => addEntries(d, [{ date, time, slot: slotFor(time), snap: snapOf(f), qty: 1 }]), `${f.name} logged`);
};
