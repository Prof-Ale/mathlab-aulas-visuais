import { clamp, resolveTime, assertPositiveFinite } from "./core/time.js";

/**
 * Valida e ordena cenas. Intervalos são [start, end):
 * início inclusivo e fim exclusivo. Sobreposições são permitidas
 * para camadas visuais intencionais.
 */
export function validateScenes(scenes, duration) {
  assertPositiveFinite(duration, "duration");
  if (!Array.isArray(scenes)) throw new TypeError("scenes deve ser um array.");
  const ids = new Set();
  const normalized = scenes.map((scene, index) => {
    if (!scene || typeof scene !== "object") {
      throw new TypeError(`Cena na posição ${index} deve ser um objeto.`);
    }
    const { id, start, end } = scene;
    if (typeof id !== "string" || id.trim() === "") {
      throw new TypeError(`Cena na posição ${index} precisa de um id não vazio.`);
    }
    if (ids.has(id)) throw new Error(`Identificador de cena duplicado: ${id}`);
    ids.add(id);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
      throw new RangeError(`Intervalo inválido na cena "${id}".`);
    }
    if (end > duration) throw new RangeError(`A cena "${id}" termina após a duração do filme.`);
    return Object.freeze({ ...scene });
  });
  return Object.freeze(normalized.sort((a,b) => a.start-b.start || a.end-b.end || a.id.localeCompare(b.id)));
}

/** Resolve cenas para o instante exato solicitado, sem quantizar o tempo. */
export function resolveScenesAt(scenes, seconds, fps, duration) {
  const { frame, time } = resolveTime(seconds, fps, duration);
  const activeScenes = scenes
    .filter(scene => time >= scene.start && (time < scene.end || (time === duration && scene.end === duration && scene.holdAtEnd === true)))
    .map(scene => Object.freeze({
      id: scene.id,
      start: scene.start,
      end: scene.end,
      localTime: time - scene.start,
      progress: clamp((time - scene.start) / (scene.end - scene.start), 0, 1),
      data: scene.data ?? null
    }));
  return Object.freeze({
    time,
    frame,
    fps,
    duration,
    activeScenes: Object.freeze(activeScenes)
  });
}

/**
 * Núcleo temporal puro. Não desenha, não reproduz áudio e não consulta
 * relógio externo. O chamador fornece o instante desejado.
 */
export function createSceneEngine({ fps = 30, duration, scenes = [] } = {}) {
  assertPositiveFinite(fps, "fps");
  assertPositiveFinite(duration, "duration");
  const validatedScenes = validateScenes(scenes, duration);
  return Object.freeze({
    fps,
    duration,
    nominalFrameCount: Math.ceil(duration * fps),
    scenes: validatedScenes,
    renderAt(seconds) {
      return resolveScenesAt(validatedScenes, seconds, fps, duration);
    }
  });
}
