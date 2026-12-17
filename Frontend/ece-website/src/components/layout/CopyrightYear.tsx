"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getCurrentYear = () => new Date().getFullYear();

export default function CopyrightYear({ initialYear }: { initialYear: number }) {
  return useSyncExternalStore(subscribe, getCurrentYear, () => initialYear);
}
