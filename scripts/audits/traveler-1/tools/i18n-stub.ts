import type { ReactNode } from "react";
export const useLocale = () => "en";
export const T = ({ children }: { children: ReactNode }) => children;
export const tp = (_l: string, s: string) => s;
