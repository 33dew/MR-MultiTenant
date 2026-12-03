import { type RefObject, useEffect } from "react";

export const KIT_STYLESHEETS: readonly string[] = [
  "/assets/motion/motion.css",
  "/assets/moments/photo-chapters/moment.css",
  "/assets/moments/word-highlight/moment.css",
];

const MOTION_MODULE = "/assets/motion/motion.js";
const MOMENTS_MODULE = "/assets/moments/moments.js";
const MOMENT_STATE: readonly string[] = ["__moment", "__momentP"];

function importAsset(path: string): Promise<unknown> {
  const url = new URL(path, document.baseURI).href;

  return import(/* @vite-ignore */ url);
}

function exported(module: unknown, name: string): ((...args: unknown[]) => unknown) | null {
  if (typeof module !== "object" || module === null) {
    return null;
  }

  const value: unknown = Reflect.get(module, name);

  return typeof value === "function" ? (...args) => Reflect.apply(value, module, args) : null;
}

type Teardown = () => void;

interface MomentInstance {
  refs: number;
  ready: Promise<Teardown | null>;
}

const instances = new WeakMap<HTMLElement, MomentInstance>();

function teardownOf(element: HTMLElement, api: unknown): Teardown {
  const destroy = exported(api, "destroy");

  return () => {
    destroy?.();

    for (const property of MOMENT_STATE) {
      Reflect.deleteProperty(element, property);
    }

    element.removeAttribute("data-moment-mounted");
  };
}

function acquire(element: HTMLElement): void {
  const existing = instances.get(element);

  if (existing !== undefined) {
    existing.refs += 1;
    return;
  }

  Reflect.set(window, "__momentsManual", true);

  instances.set(element, {
    refs: 1,
    ready: importAsset(MOMENTS_MODULE)
      .then((moments) => exported(moments, "mount")?.(element))
      .then((api) => teardownOf(element, api))
      .catch(() => {
        element.classList.add("mo-safe");
        return null;
      }),
  });
}

function release(element: HTMLElement): void {
  const instance = instances.get(element);

  if (instance === undefined) {
    return;
  }

  instance.refs -= 1;

  if (instance.refs > 0) {
    return;
  }

  void instance.ready.then((teardown) => {
    if (instance.refs === 0 && instances.get(element) === instance) {
      instances.delete(element);
      teardown?.();
    }
  });
}

export function useMoment(section: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = section.current;

    if (element === null) {
      return;
    }

    acquire(element);

    return () => release(element);
  }, [section]);
}

export function useMotion(): void {
  useEffect(() => {
    let active = true;

    importAsset(MOTION_MODULE)
      .then((motion) => {
        if (active) {
          exported(motion, "init")?.();
        }
      })
      .catch(() => {
        document.documentElement.classList.add("m-enter-done");
      });

    return () => {
      active = false;
    };
  }, []);
}
