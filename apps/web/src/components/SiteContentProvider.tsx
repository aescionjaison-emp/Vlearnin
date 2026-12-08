"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DEFAULT_SITE_CONTENT,
  SiteContent,
  getValueByPath,
  loadDraftSiteContent,
  loadLocalSiteContent,
  loadRemoteSiteContent,
  persistSiteContent,
  resetPersistedSiteContent,
  setValueByPath,
} from "@/lib/site-content";
import { CustomBlocksZone } from "./CustomBlocksZone";

interface SiteContentContextValue {
  content: SiteContent;
  isEditMode: boolean;
  setEditMode: (editing: boolean) => void;
  hasUnsavedChanges: boolean;
  saving: boolean;
  lastSavedAt: string | null;
  setByPath: (path: string, value: unknown) => void;
  appendItem: (path: string, item: unknown) => void;
  removeItem: (path: string, index: number) => void;
  getByPath: (path: string) => unknown;
  replaceContent: (next: SiteContent) => void;
  saveAndPublish: () => Promise<{ remoteSynced: boolean }>;
  resetToDefault: () => Promise<void>;
}

const SiteContentContext = createContext<SiteContentContextValue | null>(null);

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [isEditMode, setEditMode] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  useEffect(() => {
    const isEditorFrame =
      typeof window !== "undefined" &&
      window.location.search.includes("vlearnin_editor=1") &&
      window.self !== window.top;

    if (isEditorFrame) {
      setContent(loadDraftSiteContent());
    } else {
      setContent(loadLocalSiteContent());
      loadRemoteSiteContent().then((remote) => {
        if (remote) setContent(remote);
      });
    }

    const onUpdated = () => {
      setContent(isEditorFrame ? loadDraftSiteContent() : loadLocalSiteContent());
    };
    window.addEventListener("vlearnin:content-updated", onUpdated);
    window.addEventListener("vlearnin:draft-updated", onUpdated);

    let selectedEl: HTMLElement | null = null;
    let hoveredEl: HTMLElement | null = null;
    let selectModeEnabled = isEditorFrame;

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "VLEARNIN_APPLY_CONTENT" && event.data.content) {
        setContent(event.data.content);
      } else if (event.data?.type === "VLEARNIN_SET_SELECT_MODE") {
        selectModeEnabled = Boolean(event.data.enabled);
        setEditMode(selectModeEnabled);
        if (!selectModeEnabled && selectedEl) {
          selectedEl.style.outline = "";
          selectedEl = null;
        }
      } else if (event.data?.type === "VLEARNIN_APPLY_INLINE_STYLE" && event.data.styles) {
        if (selectedEl) {
          Object.assign(selectedEl.style, event.data.styles);
        }
      } else if (event.data?.type === "VLEARNIN_REPLACE_IMAGE" && selectedEl) {
        const img = selectedEl.tagName === "IMG" ? (selectedEl as HTMLImageElement) : selectedEl.querySelector("img");
        if (img && event.data.src) {
          img.src = event.data.src;
          if (event.data.alt !== undefined) img.alt = event.data.alt;
        }
      }
    };

    const onMouseOver = (e: MouseEvent) => {
      if (!isEditorFrame || !selectModeEnabled) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const editable =
        (target.closest("[data-block-id],[data-editable-path]") as HTMLElement | null) ||
        (target.closest("h1,h2,h3,h4,p,a,button,img,video,section") as HTMLElement | null);
      if (!editable || editable === selectedEl) return;
      if (hoveredEl && hoveredEl !== selectedEl) hoveredEl.style.outline = "";
      hoveredEl = editable;
      hoveredEl.style.outline = "1px dashed #C49A59";
    };

    const onClick = (e: MouseEvent) => {
      if (!isEditorFrame || !selectModeEnabled) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const editable =
        (target.closest("[data-block-id],[data-editable-path]") as HTMLElement | null) ||
        (target.closest("h1,h2,h3,h4,p,a,button,img,video,section") as HTMLElement | null) ||
        target;
      e.preventDefault();
      e.stopPropagation();
      if (selectedEl) selectedEl.style.outline = "";
      selectedEl = editable;
      selectedEl.style.outline = "2px solid #2463A6";
      selectedEl.style.outlineOffset = "2px";

      const cs = window.getComputedStyle(editable);
      const imgEl =
        editable.tagName === "IMG"
          ? (editable as HTMLImageElement)
          : editable.querySelector("img");

      window.parent.postMessage(
        {
          type: "VLEARNIN_ELEMENT_SELECTED",
          payload: {
            blockId: editable.getAttribute("data-block-id") || "",
            path: editable.getAttribute("data-editable-path") || "",
            tagName: editable.tagName.toLowerCase(),
            text: editable.innerText?.slice(0, 500) || "",
            href: (editable as HTMLAnchorElement).getAttribute?.("href") || "",
            src: imgEl?.getAttribute("src") || "",
            alt: imgEl?.getAttribute("alt") || "",
            styles: {
              color: cs.color,
              fontSize: cs.fontSize,
              fontWeight: cs.fontWeight,
              fontFamily: cs.fontFamily,
              textAlign: cs.textAlign,
              backgroundColor: cs.backgroundColor,
              borderRadius: cs.borderRadius,
            },
          },
        },
        window.location.origin,
      );
    };

    if (isEditorFrame) {
      setEditMode(true);
      window.addEventListener("message", onMessage);
      document.addEventListener("mouseover", onMouseOver, true);
      document.addEventListener("click", onClick, true);
    }

    return () => {
      window.removeEventListener("vlearnin:content-updated", onUpdated);
      window.removeEventListener("vlearnin:draft-updated", onUpdated);
      if (isEditorFrame) {
        window.removeEventListener("message", onMessage);
        document.removeEventListener("mouseover", onMouseOver, true);
        document.removeEventListener("click", onClick, true);
      }
    };
  }, []);

  const setByPath = useCallback((path: string, value: unknown) => {
    setContent((prev) => setValueByPath(prev, path, value));
    setHasUnsavedChanges(true);
  }, []);

  const appendItem = useCallback((path: string, item: unknown) => {
    setContent((prev) => {
      const current = getValueByPath(prev, path);
      const nextArr = Array.isArray(current) ? [...current, item] : [item];
      return setValueByPath(prev, path, nextArr);
    });
    setHasUnsavedChanges(true);
  }, []);

  const removeItem = useCallback((path: string, index: number) => {
    setContent((prev) => {
      const current = getValueByPath(prev, path);
      if (!Array.isArray(current)) return prev;
      const nextArr = current.filter((_, i) => i !== index);
      return setValueByPath(prev, path, nextArr);
    });
    setHasUnsavedChanges(true);
  }, []);

  const getByPath = useCallback(
    (path: string) => getValueByPath(content, path),
    [content],
  );

  const replaceContent = useCallback((next: SiteContent) => {
    setContent(next);
    setHasUnsavedChanges(true);
  }, []);

  const saveAndPublish = useCallback(async () => {
    setSaving(true);
    try {
      const res = await persistSiteContent(content);
      setHasUnsavedChanges(false);
      setLastSavedAt(new Date().toLocaleTimeString());
      return res;
    } finally {
      setSaving(false);
    }
  }, [content]);

  const resetToDefault = useCallback(async () => {
    setSaving(true);
    try {
      const def = await resetPersistedSiteContent();
      setContent(def);
      setHasUnsavedChanges(false);
      setLastSavedAt(new Date().toLocaleTimeString());
    } finally {
      setSaving(false);
    }
  }, []);

  return (
    <SiteContentContext.Provider
      value={{
        content,
        isEditMode,
        setEditMode,
        hasUnsavedChanges,
        saving,
        lastSavedAt,
        setByPath,
        appendItem,
        removeItem,
        getByPath,
        replaceContent,
        saveAndPublish,
        resetToDefault,
      }}
    >
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    return {
      content: DEFAULT_SITE_CONTENT,
      isEditMode: false,
      setEditMode: () => {},
      hasUnsavedChanges: false,
      saving: false,
      lastSavedAt: null,
      setByPath: () => {},
      appendItem: () => {},
      removeItem: () => {},
      getByPath: (path: string) => getValueByPath(DEFAULT_SITE_CONTENT, path),
      replaceContent: () => {},
      saveAndPublish: async () => ({ remoteSynced: false }),
      resetToDefault: async () => {},
    };
  }
  return ctx;
}
