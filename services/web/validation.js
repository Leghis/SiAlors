importScripts("/_ui/wasm_exec.js");
const pret = (async () => {
  const go = new Go();
  const r = await fetch("/_ui/langage.bin");
  const stream = r.body.pipeThrough(new DecompressionStream("gzip"));
  const { instance } = await WebAssembly.instantiateStreaming(
    new Response(stream, { headers: { "Content-Type": "application/wasm" } }),
    go.importObject,
  );
  go.run(instance).catch(() => self.close());
})();
onmessage = async ({ data }) => {
  try {
    await pret;
    postMessage({
      id: data.id,
      valide: self.sialorsValider(data.champs, data.texte),
    });
  } catch {
    postMessage({ id: data.id, valide: null });
  }
};
