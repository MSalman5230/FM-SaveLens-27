"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Copy, Minus, Square, X } from "lucide-react";

type TitleBar = {
  minimize: () => Promise<void>;
  isMaximized: () => Promise<boolean>;
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
};

// The desktop shell installs the bridge once per page, before hydration.
const subscribe = () => () => {};
const desktopTitleBar = () =>
  (window as Window & { __SAVELENS_TITLEBAR__?: TitleBar }).__SAVELENS_TITLEBAR__ ?? null;
const browserTitleBar = () => null;

export function useDesktopTitleBar() {
  return useSyncExternalStore(subscribe, desktopTitleBar, browserTitleBar);
}

export function WindowControls({ titleBar, onError }: { titleBar: TitleBar; onError: (error: string) => void }) {
  const [maximized, setMaximized] = useState(false);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void titleBar.isMaximized().then(value => {
          if (active) setMaximized(value);
        }).catch(() => { /* A window can close while a state check is pending. */ });
      }, 60);
    };
    refresh();
    window.addEventListener("resize", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("resize", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [titleBar]);

  function run(action: keyof Omit<TitleBar, "isMaximized">) {
    void titleBar[action]().catch(() => onError("The desktop window action could not be completed."));
  }

  const maximizeLabel = maximized ? "Restore down" : "Maximize";
  return (
    <fieldset className="window-controls" data-tauri-drag-region="false">
      <legend className="sr-only">Window controls</legend>
      <button type="button" aria-label="Minimize" title="Minimize" onClick={() => run("minimize")}><Minus /></button>
      <button type="button" aria-label={maximizeLabel} title={maximizeLabel} onClick={() => run("toggleMaximize")}>
        {maximized ? <Copy /> : <Square />}
      </button>
      <button type="button" className="window-close" aria-label="Close window" title="Close" onClick={() => run("close")}><X /></button>
    </fieldset>
  );
}
