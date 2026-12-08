"use client";

import React, { useState } from "react";
import { Pencil, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { useSiteContent } from "./SiteContentProvider";
import { ImageDropzoneInput } from "./ImageDropzoneInput";

export function EditableText({
  path,
  value,
  as: Tag = "span",
  className = "",
  numeric = false,
}: {
  path: string;
  value: string | number;
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4" | "div";
  className?: string;
  numeric?: boolean;
}) {
  const { content, isEditMode, setByPath } = useSiteContent();
  const customStyle = (content.elementStyles?.[path] || {}) as React.CSSProperties;
  const isHidden = (content.hiddenPaths || []).includes(path);

  if (isHidden && !isEditMode) return null;

  if (!isEditMode) {
    return (
      <Tag data-editable-path={path} style={customStyle} className={className}>
        {value}
      </Tag>
    );
  }

  return (
    <Tag
      data-editable-path={path}
      style={{ ...customStyle, ...(isHidden ? { opacity: 0.35 } : {}) }}
      contentEditable
      suppressContentEditableWarning
      title={`Click to edit (${path})`}
      onBlur={(e: React.FocusEvent<HTMLElement>) => {
        const raw = e.currentTarget.textContent ?? "";
        const nextVal = numeric ? Number(raw.replace(/[^0-9.-]/g, "")) : raw;
        if (numeric && Number.isNaN(nextVal as number)) return;
        setByPath(path, nextVal);
        if (typeof window !== "undefined" && window.self !== window.top) {
          window.parent.postMessage(
            { type: "VLEARNIN_TEXT_CHANGED", path, value: nextVal },
            window.location.origin,
          );
        }
      }}
      className={`${className} outline-dashed outline-1 outline-transparent hover:outline-[#EA580C] focus:outline-[#1D4ED8] focus:outline-2 focus:bg-white/95 focus:text-[#111827] rounded-[6px] px-0.5 transition-all cursor-text`}
    >
      {value}
    </Tag>
  );
}

export function EditableImageTrigger({
  path,
  currentSrc,
  altPath,
  currentAlt,
}: {
  path: string;
  currentSrc: string;
  altPath?: string;
  currentAlt?: string;
}) {
  const { isEditMode, setByPath } = useSiteContent();
  const [open, setOpen] = useState(false);
  const [srcVal, setSrcVal] = useState(currentSrc);
  const [altVal, setAltVal] = useState(currentAlt || "");

  if (!isEditMode) return null;

  return (
    <div
      className="absolute top-3 right-3 z-30"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => {
          setSrcVal(currentSrc);
          setAltVal(currentAlt || "");
          setOpen((v) => !v);
        }}
        className="inline-flex items-center gap-1.5 bg-[#1D4ED8]/95 hover:bg-[#EA580C] text-white text-[11px] font-nav font-bold px-2.5 py-1.5 rounded-[10px] shadow-md cursor-pointer transition-colors"
      >
        <ImageIcon className="w-3.5 h-3.5" />
        <span>Edit Image</span>
      </button>

      {open && (
        <div className="mt-2 w-80 bg-white text-[#111827] border border-[#E5E7EB] shadow-xl p-3 rounded-[15px] space-y-2.5">
          <label className="block text-[11px] font-nav font-bold text-[#1D4ED8]">
            Upload, Drag &amp; Drop, or Paste Image URL
          </label>
          <ImageDropzoneInput
            compact
            value={srcVal}
            onChange={(next) => {
              setSrcVal(next);
              setByPath(path, next);
            }}
          />
          {altPath && (
            <>
              <label className="block text-[11px] font-nav font-bold text-[#1D4ED8]">
                Alt Text
              </label>
              <input
                type="text"
                value={altVal}
                onChange={(e) => setAltVal(e.target.value)}
                className="w-full border border-[#E5E7EB] px-2.5 py-1.5 text-xs rounded-[10px]"
              />
            </>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs px-2.5 py-1 border border-[#E5E7EB] rounded-[8px] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setByPath(path, srcVal.trim() || currentSrc);
                if (altPath) setByPath(altPath, altVal);
                setOpen(false);
              }}
              className="text-xs px-3 py-1 bg-[#1D4ED8] text-white rounded-[8px] font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <Pencil className="w-3 h-3" />
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function EditableAddButton({
  path,
  createItem,
  label,
  className = "",
}: {
  path: string;
  createItem: () => unknown;
  label: string;
  className?: string;
}) {
  const { isEditMode, appendItem } = useSiteContent();
  if (!isEditMode) return null;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        appendItem(path, createItem());
      }}
      className={`inline-flex items-center gap-1.5 bg-[#EA580C] hover:bg-[#C2410C] text-white font-nav text-xs font-bold px-3.5 py-2 rounded-[12px] shadow-sm cursor-pointer transition-colors ${className}`}
    >
      <Plus className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );
}

export function EditableDeleteButton({
  path,
  index,
  label = "Delete",
  className = "",
  onAfterDelete,
}: {
  path: string;
  index: number;
  label?: string;
  className?: string;
  onAfterDelete?: () => void;
}) {
  const { isEditMode, removeItem } = useSiteContent();
  if (!isEditMode) return null;

  return (
    <button
      type="button"
      title={label}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        removeItem(path, index);
        onAfterDelete?.();
      }}
      className={`inline-flex items-center gap-1 bg-red-600/95 hover:bg-red-700 text-white font-nav text-[11px] font-bold px-2.5 py-1 rounded-[10px] shadow-sm cursor-pointer transition-colors ${className}`}
    >
      <Trash2 className="w-3 h-3" />
      <span>{label}</span>
    </button>
  );
}
