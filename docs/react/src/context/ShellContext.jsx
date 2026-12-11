import { createContext, useContext } from "react";

export const ShellContext = createContext({
  openThemeStudio: () => {},
});

export function useShell() {
  return useContext(ShellContext);
}
