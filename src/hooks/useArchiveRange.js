import { useEffect, useMemo, useRef, useState } from "react";
import { fetchArchiveIndex, fetchArchiveDay, fetchSectionArchiveIndex, fetchSectionArchiveDay } from "../lib/newsApi.js";
import { belongsToSection, madridDay, mergeNewsById } from "../lib/archive.js";
import { filterFreshNewsItems } from "../lib/newsFreshness.js";

const BATCH_DAYS = 3;

/**
 * Completa una lista de titulares con días del archivo hasta cubrir un rango (14, 30, 60 o 90 días…).
 * Solo descarga días cuando hacen falta (needMore), de tres en tres y del más reciente al más antiguo,
 * así el rendimiento no cambia si nadie pide días antiguos.
 *
 * - scope: slug de sección (usa /data/archivo/secciones/<slug>/), o null para todo el archivo.
 * - baseItems: lo que ya trae la página (news.json o la sección), del más nuevo al más antiguo.
 * - cutoffMs: inicio del rango.
 */
export function useArchiveRange({ scope = null, baseItems, cutoffMs, needMore = false, enabled = true }) {
  const [index, setIndex] = useState(null);
  const [indexState, setIndexState] = useState("idle"); // idle | loading | ready | missing
  const [sectionFiles, setSectionFiles] = useState(false);
  const [extra, setExtra] = useState({ scope, list: [] });
  const [loadedDays, setLoadedDays] = useState(() => new Set());
  const [loading, setLoading] = useState(false);
  const scopeRef = useRef(scope);

  // Al cambiar de sección se empieza de cero.
  useEffect(() => {
    scopeRef.current = scope;
    setIndex(null);
    setIndexState("idle");
    setSectionFiles(false);
    setExtra({ scope, list: [] });
    setLoadedDays(new Set());
    setLoading(false);
  }, [scope]);

  const baseOldestDay = useMemo(() => {
    const list = Array.isArray(baseItems) ? baseItems : [];
    let min = Infinity;
    for (const it of list) {
      const ts = Date.parse(it?.fecha_publicacion || "");
      if (Number.isFinite(ts) && ts < min) min = ts;
    }
    return Number.isFinite(min) ? madridDay(new Date(min).toISOString()) : null;
  }, [baseItems]);

  const cutoffDay = cutoffMs == null ? null : madridDay(new Date(cutoffMs).toISOString());

  // Días del índice dentro del rango que la lista base no cubre del todo y aún no se han bajado.
  const pendingDays = useMemo(() => {
    if (!index || !cutoffDay) return [];
    return index.days
      .map((d) => d?.day)
      .filter((day) => typeof day === "string" && day >= cutoffDay && (!baseOldestDay || day <= baseOldestDay) && !loadedDays.has(day))
      .sort((a, b) => (a < b ? 1 : -1));
  }, [index, cutoffDay, baseOldestDay, loadedDays]);

  const wantsArchive = enabled && Boolean(cutoffDay) && (!baseOldestDay || cutoffDay <= baseOldestDay);

  // El índice se pide solo cuando el rango va más allá de la lista base. Una respuesta que llega
  // después de cambiar de sección se descarta (scopeRef), no por re-render.
  useEffect(() => {
    if (!wantsArchive || indexState !== "idle") return;
    const current = scope;
    setIndexState("loading");
    (async () => {
      let idx = null;
      let perSection = false;
      if (current) {
        idx = await fetchSectionArchiveIndex(current);
        perSection = Boolean(idx);
      }
      if (!idx) idx = await fetchArchiveIndex();
      if (scopeRef.current !== current) return;
      setSectionFiles(perSection);
      setIndex(idx);
      setIndexState(idx ? "ready" : "missing");
    })().catch(() => {
      if (scopeRef.current === current) setIndexState("missing");
    });
  }, [wantsArchive, indexState, scope]);

  useEffect(() => {
    if (!wantsArchive || !needMore || loading || indexState !== "ready" || pendingDays.length === 0) return;
    const current = scope;
    const days = pendingDays.slice(0, BATCH_DAYS);
    setLoading(true);
    (async () => {
      const lists = await Promise.all(
        days.map((day) => (sectionFiles ? fetchSectionArchiveDay(current, day) : fetchArchiveDay(day)))
      );
      if (scopeRef.current !== current) return;
      let added = filterFreshNewsItems(lists.flat());
      if (current && !sectionFiles) added = added.filter((it) => belongsToSection(it, current));
      setExtra((prev) => ({ scope: current, list: mergeNewsById(prev.scope === current ? prev.list : [], added) }));
      setLoadedDays((prev) => {
        const next = new Set(prev);
        days.forEach((d) => next.add(d));
        return next;
      });
      setLoading(false);
    })().catch(() => {
      if (scopeRef.current === current) setLoading(false);
    });
  }, [wantsArchive, needMore, loading, indexState, pendingDays, sectionFiles, scope]);

  // Lo bajado de otra sección nunca se mezcla (ni durante el primer render tras cambiar).
  const extraList = extra.scope === scope ? extra.list : [];
  const items = useMemo(
    () => (enabled && extraList.length ? mergeNewsById(baseItems || [], extraList) : baseItems || []),
    [baseItems, extraList, enabled]
  );

  // Total aproximado de titulares del rango según el índice (días completos dentro del rango).
  const rangeTotal = useMemo(() => {
    if (!index || !cutoffDay) return null;
    return index.days.reduce((sum, d) => (d?.day >= cutoffDay ? sum + (Number(d.count) || 0) : sum), 0);
  }, [index, cutoffDay]);

  const indexPending = wantsArchive && (indexState === "idle" || indexState === "loading");
  return {
    items,
    loading: loading || (needMore && indexPending),
    hasMore: wantsArchive && (indexPending || pendingDays.length > 0),
    rangeTotal,
    archiveMissing: indexState === "missing",
  };
}
