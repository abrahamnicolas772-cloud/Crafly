"use client";

import { syncLegacyFields } from "@/components/studio/layers";
import { INITIAL_STUDIO, type StudioState } from "@/components/studio/types";
import { useCallback, useRef, useState } from "react";

const LIMIT = 40;

export type StudioPatch = (fn: (current: StudioState) => StudioState, record?: boolean) => void;

export function useStudioEditor(initial: StudioState = INITIAL_STUDIO) {
  const [state, setState] = useState<StudioState>(initial);
  const stateRef = useRef(state);
  const past = useRef<StudioState[]>([]);
  const future = useRef<StudioState[]>([]);
  const [, bump] = useState(0);

  const update = useCallback((fn: (current: StudioState) => StudioState, record = true) => {
    const current = stateRef.current;
    const next = syncLegacyFields(fn(current));
    if (next === current) return;
    if (record) {
      past.current = [...past.current.slice(-LIMIT), current];
      future.current = [];
    }
    stateRef.current = next;
    setState(next);
    if (record) bump((value) => value + 1);
  }, []);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current = [...future.current, stateRef.current];
    stateRef.current = prev;
    setState(prev);
    bump((value) => value + 1);
  }, []);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current = [...past.current, stateRef.current];
    stateRef.current = next;
    setState(next);
    bump((value) => value + 1);
  }, []);

  const replace = useCallback((next: StudioState) => {
    const normalized = syncLegacyFields(next);
    stateRef.current = normalized;
    setState(normalized);
    past.current = [];
    future.current = [];
    bump((value) => value + 1);
  }, []);

  const begin = useCallback(() => {
    past.current = [...past.current.slice(-LIMIT), stateRef.current];
    future.current = [];
    bump((value) => value + 1);
  }, []);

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
