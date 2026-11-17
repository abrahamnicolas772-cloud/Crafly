"use client";

import { syncLegacyFields } from "@/components/studio/layers";
import { INITIAL_STUDIO, type StudioState } from "@/components/studio/types";
import { useCallback, useRef, useState } from "react";

const LIMIT = 40;

export type StudioPatch = (fn: (current: StudioState) => StudioState, record?: boolean) => void;

export function useStudioEditor(initial: StudioState = INITIAL_STUDIO) {
  const [state, setState] = useState<StudioState>(initial);
  const past = useRef<StudioState[]>([]);
  const future = useRef<StudioState[]>([]);
  const [, bump] = useState(0);

  const update = useCallback((fn: (current: StudioState) => StudioState, record = true) => {
    setState((current) => {
      const next = syncLegacyFields(fn(current));
      if (next === current) return current;
      if (record) {
        past.current = [...past.current.slice(-LIMIT), current];
        future.current = [];
        bump((value) => value + 1);
      }
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    setState((current) => {
      future.current = [...future.current, current];
      bump((value) => value + 1);
      return prev;
    });
  }, []);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    setState((current) => {
      past.current = [...past.current, current];
      bump((value) => value + 1);
      return next;
    });
  }, []);

  const replace = useCallback((next: StudioState) => {
    setState(syncLegacyFields(next));
    past.current = [];
    future.current = [];
    bump((value) => value + 1);
  }, []);

  const begin = useCallback(() => {
    past.current = [...past.current.slice(-LIMIT), state];
    future.current = [];
    bump((value) => value + 1);
  }, [state]);

  return {
    state,
    update,
    undo,
    redo,
    replace,
    begin,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
  };
}
