// Piezas automáticas con datos oficiales (luz de REE, sumario del BOE). Se piden al servidor
// en lugar de ir dentro del paquete: el prerender las deja en /data/piezas/.
import { useEffect, useState } from "react";

let indexPromise = null;
const pieceCache = new Map();

export function loadAutomaticIndex() {
  if (!indexPromise) {
    indexPromise = fetch("/data/piezas/indice.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => (Array.isArray(list) ? list : []))
      .catch(() => {
        indexPromise = null;
        return [];
      });
  }
  return indexPromise;
}

export function loadAutomaticPiece(slug) {
  if (!/^[a-z0-9-]+$/.test(slug || "")) return Promise.resolve(null);
  if (!pieceCache.has(slug)) {
    pieceCache.set(
      slug,
      fetch(`/data/piezas/${slug}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => {
          pieceCache.delete(slug);
          return null;
        })
    );
  }
  return pieceCache.get(slug);
}

// Devuelve { list, loaded }: «loaded» permite reservar sitio mientras llega el índice
// y evitar que el contenido de debajo salte (CLS).
export function useAutomaticIndexState() {
  const [state, setState] = useState({ list: [], loaded: false });
  useEffect(() => {
    let alive = true;
    loadAutomaticIndex().then((l) => alive && setState({ list: l, loaded: true }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

export function useAutomaticIndex() {
  return useAutomaticIndexState().list;
}

// Devuelve { piece, loading } para un slug que no está entre las piezas fijas.
export function useAutomaticPiece(slug, enabled) {
  const [state, setState] = useState({ piece: null, loading: Boolean(enabled) });
  useEffect(() => {
    if (!enabled) {
      setState({ piece: null, loading: false });
      return undefined;
    }
    let alive = true;
    setState({ piece: null, loading: true });
    loadAutomaticPiece(slug).then((piece) => alive && setState({ piece, loading: false }));
    return () => {
      alive = false;
    };
  }, [slug, enabled]);
  return state;
}
