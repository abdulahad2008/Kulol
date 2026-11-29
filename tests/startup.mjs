import { Window } from "happy-dom";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const html = await readFile("index.html", "utf8");
for (const event of ["kulol:error", "error", "kulol:ready"]) {
  const w = new Window();
  w.document.write(html.replace(/<script type="module"[^>]*><\/script>/g, ""));
  const script = w.document.querySelector("script").textContent;
  w.eval(script);
  assert.equal(w.document.querySelector("#startup").style.display, "flex");
  if (event === "error")
    w.dispatchEvent(
      new w.ErrorEvent("error", { message: "Failed to load module" }),
    );
  else
    w.dispatchEvent(new w.CustomEvent(event, { detail: "WebGL unavailable" }));
  if (event === "kulol:ready")
    assert.equal(w.document.querySelector("#startup").style.display, "none");
  else {
    assert.equal(w.document.querySelector("#startup-retry").hidden, false);
    assert.ok(
      w.document.querySelector("#startup-detail").textContent.length > 0,
    );
  }
  await w.happyDOM.close();
}
console.log(
  "PASS initial loading UI, failed import/runtime error, retry visibility, first frame success",
);
