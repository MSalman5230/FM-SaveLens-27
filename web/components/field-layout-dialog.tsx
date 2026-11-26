"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Columns3, GripVertical, Lock, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { moveField } from "@/lib/filter-toolbar";
import { columnMatches } from "@/lib/player-columns";

type LayoutField = { id: string; label: string; group: string; description?: string; keywords?: string };

export function FieldLayoutDialog({ kind, fields, selected, onChange, disabled, lockedId, actions }: {
  kind: "filters" | "columns";
  fields: LayoutField[];
  selected: string[];
  onChange: (ids: string[]) => void;
  disabled: boolean;
  lockedId?: string;
  actions?: ReactNode;
}) {
  const [search, setSearch] = useState("");
  const [dragging, setDragging] = useState("");
  const [drop, setDrop] = useState("");
  const drag = useRef<{ id: string; pointerId: number } | null>(null);
  const isFilters = kind === "filters";
  const title = isFilters ? "Filter" : "Edit columns";
  const Icon = isFilters ? SlidersHorizontal : Columns3;
  const byId = new Map(fields.map(field => [field.id, field]));
  const selectedIds = new Set(selected);
  const shown = selected.flatMap(id => byId.get(id) ?? []);
  const groups = new Map<string, LayoutField[]>();
  for (const field of fields) {
    if (!columnMatches(field, search)) continue;
    const group = groups.get(field.group);
    if (group) group.push(field);
    else groups.set(field.group, [field]);
  }

  function reorder(from: string, to: string) {
    if (from === lockedId || to === lockedId || from === to) return;
    onChange(moveField(selected, from, to));
  }
  function stopDrag() {
    drag.current = null;
    setDragging("");
    setDrop("");
  }
  function startDrag(event: PointerEvent<HTMLSpanElement>, id: string) {
    if (!event.isPrimary || event.button !== 0 || drag.current) return;
    event.preventDefault();
    // Keep the gesture inside the webview instead of starting an OS file drag.
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id, pointerId: event.pointerId };
    setDragging(id);
  }
  function targetAt(event: PointerEvent<HTMLOListElement>, source: string) {
    const row = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-order-id]");
    const id = row?.dataset.orderId;
    return row && event.currentTarget.contains(row) && id !== lockedId && id !== source ? id ?? "" : "";
  }
  function updateDrag(event: PointerEvent<HTMLOListElement>) {
    const active = drag.current;
    if (active?.pointerId === event.pointerId) setDrop(targetAt(event, active.id));
  }
  function finishDrag(event: PointerEvent<HTMLOListElement>) {
    const active = drag.current;
    if (active?.pointerId !== event.pointerId) return;
    const id = targetAt(event, active.id);
    stopDrag();
    if (id) reorder(active.id, id);
  }
  function cancelDrag(event: PointerEvent<HTMLOListElement>) {
    if (drag.current?.pointerId === event.pointerId) stopDrag();
  }

  return (
    <Dialog onOpenChange={open => {
      if (open) setSearch("");
      else stopDrag();
    }}>
      <DialogTrigger render={<Button type="button" variant="outline" className={isFilters ? "edit-filters" : undefined} disabled={disabled} />}>
        <Icon size={16} /> {title}
      </DialogTrigger>
      <DialogContent className="field-layout-dialog" data-layout={kind}>
        <DialogHeader className="layout-dialog-header">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {isFilters
              ? "Choose and reorder the controls on the top bar. Unchecking a filter also clears its value."
              : "Choose and reorder the columns in the player table."}
          </DialogDescription>
        </DialogHeader>
        <div className="layout-dialog-body">
          <section className="layout-catalog" aria-label={`All ${kind}`}>
            <Input type="search" aria-label={`Search ${kind}`} placeholder={`Search ${kind}…`} value={search} onChange={event => setSearch(event.target.value)} />
            <div className="layout-options">
              {[...groups].map(([group, items]) => (
                <fieldset className="layout-field-group" key={group}>
                  <legend>{group}</legend>
                  <div className="layout-option-grid">
                    {items.map(field => (
                      <label className="layout-option" key={field.id} title={field.description}>
                        <Checkbox aria-label={field.label} checked={selectedIds.has(field.id)} disabled={field.id === lockedId}
                          onCheckedChange={checked => onChange(checked ? [...selected, field.id] : selected.filter(id => id !== field.id))} />
                        <span>{field.label}{field.id === lockedId && <small> · Pinned</small>}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {groups.size === 0 && <output className="layout-empty">No {kind} match your search.</output>}
            </div>
          </section>
          <section className="layout-order" aria-label={isFilters ? "Toolbar order" : "Column order"}>
            <h3>{isFilters ? "On the toolbar" : "Column order"} <span aria-live="polite">{shown.length}</span></h3>
            <ol className="layout-order-list" onPointerMove={updateDrag} onPointerUp={finishDrag}
              onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}>
              {shown.map((field, index) => {
                const locked = field.id === lockedId;
                return (
                  <li key={field.id}>
                    <div className="layout-order-row" data-order-id={field.id} data-drop={drop === field.id || undefined}
                      data-dragging={dragging === field.id || undefined}>
                      {locked ? <span className="layout-order-handle" title="Pinned"><Lock size={12} /></span>
                        : <span className="layout-order-handle" data-drag-handle title={`Drag ${field.label} to reorder`}
                          onPointerDown={event => startDrag(event, field.id)}><GripVertical size={13} /></span>}
                      <span className="layout-order-label" title={field.label}>{field.label}</span>
                      {!locked && <>
                        <Button type="button" variant="ghost" size="icon-xs" aria-label={`Move ${field.label} up`}
                          disabled={index === 0 || shown[index - 1]?.id === lockedId}
                          onClick={() => reorder(field.id, shown[index - 1].id)}><ChevronUp size={13} /></Button>
                        <Button type="button" variant="ghost" size="icon-xs" aria-label={`Move ${field.label} down`}
                          disabled={index === shown.length - 1}
                          onClick={() => reorder(field.id, shown[index + 1].id)}><ChevronDown size={13} /></Button>
                      </>}
                    </div>
                  </li>
                );
              })}
            </ol>
            {shown.length === 0 && <p className="layout-empty">Check a filter to add it to the toolbar.</p>}
          </section>
        </div>
        <DialogFooter className="layout-dialog-footer">
          <div className="layout-dialog-actions">{actions}</div>
          <DialogClose render={<Button size="sm" />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
