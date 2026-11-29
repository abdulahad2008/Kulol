import("./main").catch((error: unknown) => {
  window.dispatchEvent(
    new CustomEvent("kulol:error", {
      detail: error instanceof Error ? error.message : String(error),
    }),
  );
});
