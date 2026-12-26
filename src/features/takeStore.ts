import { context, mixOutput } from "../engine/audio";

export type Take = {
  id: number;
  title: string;
  instrument: string;
  duration: number;
  blob: Blob;
};

function library<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const request = indexedDB.open("surtaal-takes", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("takes", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("takes", mode);
      tx.onabort = () => reject(tx.error);
      try {
        const result = operation(tx.objectStore("takes"));
        tx.oncomplete = () => resolve(result.result);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export const listTakes = () =>
  library<Take[]>("readonly", (store) => store.getAll());
export const saveTake = (take: Take) =>
  library("readwrite", (store) => store.put(take));
export const removeTake = (id: number) =>
  library("readwrite", (store) => store.delete(id));

export function capture(
  instrument: string,
  finish: (take: Take | null) => void,
) {
  const ctx = context(),
    output = mixOutput();
  const stream = ctx.createMediaStreamDestination();
  const meter = ctx.createAnalyser();
  meter.fftSize = 1024;
  const data = new Float32Array(meter.fftSize);
  const id = Date.now(),
    start = ctx.currentTime;
  const chunks: Blob[] = [];
  let duration = 0,
    failed = false;
  function dispose() {
    stream.stream.getTracks().forEach((track) => track.stop());
    output.disconnect(stream);
    output.disconnect(meter);
  }
  output.connect(stream);
  output.connect(meter);
  try {
    const recorder = new MediaRecorder(stream.stream);
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onerror = () => {
      failed = true;
    };
    recorder.onstop = () => {
      dispose();
      const blob = new Blob(chunks, {
        type: recorder.mimeType || chunks[0]?.type,
      });
      finish(
        !failed && blob.size && duration > 0.15
          ? {
              id,
              instrument,
              title:
                instrument +
                " · " +
                new Date(id).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                }),
              duration,
              blob,
            }
          : null,
      );
    };
    recorder.start(1000);
    return {
      read() {
        meter.getFloatTimeDomainData(data);
        let peak = 0;
        for (const n of data) peak = Math.max(peak, Math.abs(n));
        return { seconds: ctx.currentTime - start, peak };
      },
      stop() {
        duration = ctx.currentTime - start;
        if (recorder.state !== "inactive") recorder.stop();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

export function download(take: Take) {
  const link = document.createElement("a");
  const ext = take.blob.type.includes("mp4")
    ? "m4a"
    : take.blob.type.includes("ogg")
      ? "ogg"
      : "webm";
  link.download = take.title.replace(/[^\p{L}\p{N} _.-]/gu, "-") + "." + ext;
  link.href = URL.createObjectURL(take.blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
