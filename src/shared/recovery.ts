/** What the "not responding" dialog offers, in both layouts. */
export type HungChoice = 'wait' | 'reload' | 'sleep';

export const hungButtons = (canSleep: boolean): string[] => (canSleep ? ['Wait', 'Reload', 'Sleep tab'] : ['Wait', 'Reload']);

/** Turns the dialog's answer into an action. Unknown answers mean "keep waiting". */
export function hungChoice(response: number, canSleep: boolean): HungChoice {
  if (response === 1) return 'reload';
  if (response === 2 && canSleep) return 'sleep';
  return 'wait';
}
