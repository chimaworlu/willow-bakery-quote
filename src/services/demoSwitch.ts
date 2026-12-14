/** A demo switch ("Fail the next quote"): on or off, with listeners for the footer controls. */
export type DemoSwitch = {
  get: () => boolean;
  set: (value: boolean) => void;
  subscribe: (listener: () => void) => () => void;
};

export function createSwitch(): DemoSwitch {
  let on = false;
  const listeners = new Set<() => void>();
  return {
    get: () => on,
    set(value) {
      on = value;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
