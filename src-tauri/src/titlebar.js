(() => {
  const invoke = (command) => window.__TAURI_INTERNALS__.invoke("plugin:window|" + command);
  Object.defineProperty(window, "__SAVELENS_TITLEBAR__", {
    value: Object.freeze({
      minimize: () => invoke("minimize"),
      isMaximized: () => invoke("is_maximized"),
      toggleMaximize: () => invoke("internal_toggle_maximize"),
      close: () => invoke("close"),
    }),
  });
})();
