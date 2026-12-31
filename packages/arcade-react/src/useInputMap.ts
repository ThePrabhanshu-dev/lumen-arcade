'use client';

import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

export interface InputBinding {
  /** KeyboardEvent.code values, for example "ArrowLeft" or "KeyA". */
  keys?: readonly string[];
  /** Standard Gamepad button indexes mapped to a digital action. */
  buttons?: readonly number[];
  /** Gamepad axis mapped to a digital action, such as a d-pad or stick. */
  axes?: readonly { axis: number; direction: 1 | -1; threshold?: number }[];
}

export type InputMapConfig = Record<string, InputBinding>;

export interface TouchButtonProps {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerLeave: (event: ReactPointerEvent<HTMLElement>) => void;
  onContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
  'aria-label': string;
  type: 'button';
}

export interface InputMapApi {
  isDown(action: string): boolean;
  /** True once after an edge, then clears. */
  consumePressed(action: string): boolean;
  press(action: string): void;
  release(action: string): void;
  clear(): void;
  getTouchButtonProps(action: string, label?: string): TouchButtonProps;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

function gamepadActionActive(gamepad: Gamepad, binding: InputBinding): boolean {
  if (binding.buttons?.some((index) => gamepad.buttons[index]?.pressed)) return true;
  return (
    binding.axes?.some(({ axis, direction, threshold = 0.5 }) => {
      const value = gamepad.axes[axis] ?? 0;
      return direction === 1 ? value > threshold : value < -threshold;
    }) ?? false
  );
}

/**
 * Unify keyboard, pointer/touch buttons, and the Gamepad API into named actions.
 * Simulation code reads isDown/consumePressed from its fixed-step callback.
 */
export function useInputMap(config: InputMapConfig, enabled = true): InputMapApi {
  const down = useRef(new Set<string>());
  const pressed = useRef(new Set<string>());
  const configRef = useRef(config);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const press = useCallback((action: string) => {
    if (!down.current.has(action)) pressed.current.add(action);
    down.current.add(action);
  }, []);

  const release = useCallback((action: string) => {
    down.current.delete(action);
  }, []);

  const clear = useCallback(() => {
    down.current.clear();
    pressed.current.clear();
  }, []);

  useEffect(() => {
    if (!enabled) {
      down.current.clear();
      pressed.current.clear();
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isTypingTarget(event.target)) return;
      let matched = false;
      for (const [action, binding] of Object.entries(configRef.current)) {
        if (!binding.keys?.includes(event.code)) continue;
        matched = true;
        press(action);
      }
      if (matched) event.preventDefault();
    };

    const onKeyUp = (event: KeyboardEvent) => {
      for (const [action, binding] of Object.entries(configRef.current)) {
        if (binding.keys?.includes(event.code)) release(action);
      }
    };

    const onBlur = () => {
      for (const action of [...down.current]) {
        if (!pressed.current.has(action)) down.current.delete(action);
      }
    };

    let frameId = 0;
    let previous = new Map<string, boolean>();
    const pollGamepads = () => {
      const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
      const current = new Map<string, boolean>();
      for (const [action, binding] of Object.entries(configRef.current)) {
        const active = Array.from(pads).some(
          (pad) => pad !== null && gamepadActionActive(pad, binding),
        );
        current.set(action, active);
        if (active && previous.get(action) !== true) press(action);
        if (!active) down.current.delete(action);
      }
      previous = current;
      frameId = requestAnimationFrame(pollGamepads);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    frameId = requestAnimationFrame(pollGamepads);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      cancelAnimationFrame(frameId);
    };
  }, [enabled, press, release]);

  const isDown = useCallback((action: string) => down.current.has(action), []);

  const consumePressed = useCallback((action: string) => {
    const had = pressed.current.has(action);
    pressed.current.delete(action);
    return had;
  }, []);

  const getTouchButtonProps = useCallback(
    (action: string, label = action): TouchButtonProps => ({
      type: 'button',
      'aria-label': label,
      onPointerDown: (event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        press(action);
      },
      onPointerUp: () => release(action),
      onPointerCancel: () => release(action),
      onPointerLeave: () => release(action),
      onContextMenu: (event) => event.preventDefault(),
    }),
    [press, release],
  );

  return { isDown, consumePressed, press, release, clear, getTouchButtonProps };
}
