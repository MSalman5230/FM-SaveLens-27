"use client";

import { useState, type SubmitEvent } from "react";
import { ListFilter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { attributeRangeError, type AttributeRange, type AttributeRanges } from "@/lib/attribute-filters";
import type { Attribute } from "@/lib/scout-api";

const emptyRange: AttributeRange = { min: "", max: "" };

export function AttributeFilterDialog({ attributes, ranges, onApply, disabled }: {
  attributes: Attribute[];
  ranges: AttributeRanges;
  onApply: (ranges: AttributeRanges) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [setOnly, setSetOnly] = useState(false);
  const [draft, setDraft] = useState<AttributeRanges>({});
  const appliedCount = Object.keys(ranges).length;
  const draftCount = Object.keys(draft).length;
  const groups = new Map<string, Attribute[]>();
  const words = search.trim().toLocaleLowerCase().split(/\s+/);
  let firstError: string | undefined;
  for (const attribute of attributes) {
    const range = draft[attribute.key];
    if (!firstError && range) {
      const error = attributeRangeError(range);
      if (error) firstError = `${attribute.label} — ${error}`;
    }
    if (setOnly && !range) continue;
    const text = `${attribute.label} ${attribute.group}`.toLocaleLowerCase();
    if (!words.every(word => text.includes(word))) continue;
    const group = groups.get(attribute.group);
    if (group) group.push(attribute);
    else groups.set(attribute.group, [attribute]);
  }

  function changeRange(key: string, range: AttributeRange) {
    setDraft(current => {
      const next = { ...current };
      if (range.min || range.max) next[key] = range;
      else delete next[key];
      return next;
    });
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (firstError || disabled) return;
    onApply(draft);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={next => {
      if (next) {
        setDraft(ranges);
        setSearch("");
        setSetOnly(false);
      }
      setOpen(next);
    }}>
      <DialogTrigger render={<Button type="button" variant="outline" className="edit-filters" disabled={disabled} />}>
        <ListFilter size={16} /> Filter by attributes
        {appliedCount > 0 && <span className="attribute-filter-count" title={`${appliedCount} active attribute ranges`}>{appliedCount}</span>}
      </DialogTrigger>
      <DialogContent className="field-layout-dialog attribute-range-dialog">
        <DialogHeader className="layout-dialog-header">
          <DialogTitle>Filter by attributes</DialogTitle>
          <DialogDescription>Set a minimum, a maximum, or both from 1 to 20. Players must match every set range.</DialogDescription>
        </DialogHeader>
        <form className="attribute-range-form" noValidate onSubmit={submit}>
          <div className="attribute-range-tools">
            <Input type="search" aria-label="Search attributes" placeholder="Search attributes…" value={search} onChange={event => setSearch(event.target.value)} />
            <Button type="button" size="sm" variant={setOnly ? "secondary" : "ghost"} aria-pressed={setOnly}
              onClick={() => setSetOnly(value => !value)}>Show set ranges</Button>
          </div>
          <div className="attribute-range-list">
            <table>
              <thead>
                <tr><th scope="col">Attribute</th><th scope="col">Min</th><th scope="col">Max</th><th scope="col"><span className="sr-only">Clear range</span></th></tr>
              </thead>
              {[...groups].map(([group, fields]) => (
                <tbody key={group}>
                  <tr className="attribute-range-group"><th scope="rowgroup" colSpan={4}>{group}</th></tr>
                  {fields.map(attribute => {
                    const range = draft[attribute.key] ?? emptyRange;
                    const isSet = Boolean(range.min || range.max);
                    const invalid = !!attributeRangeError(range);
                    return (
                      <tr className="attribute-range-row" key={attribute.key} data-set={isSet || undefined}>
                        <th scope="row">{attribute.label}</th>
                        {(["min", "max"] as const).map(bound => (
                          <td key={bound}><Input
                            aria-label={`${attribute.label} ${bound === "min" ? "minimum" : "maximum"}`}
                            aria-invalid={invalid || undefined}
                            type="number" min={1} max={20} step={1} placeholder="Any" value={range[bound]}
                            onChange={event => changeRange(attribute.key, { ...range, [bound]: event.target.value })} /></td>
                        ))}
                        <td>{isSet && <Button type="button" variant="ghost" size="icon-xs" aria-label={`Clear ${attribute.label} range`}
                          onClick={() => changeRange(attribute.key, emptyRange)}><X size={13} /></Button>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              ))}
            </table>
            {groups.size === 0 && <output className="layout-empty">{search ? "No matching attributes." : "No attribute ranges set."}</output>}
          </div>
          <DialogFooter className="layout-dialog-footer attribute-range-footer">
            <div className="attribute-range-feedback">
              <Button type="button" size="sm" variant="ghost" disabled={!draftCount} onClick={() => setDraft({})}>Clear ranges</Button>
              <output aria-live="polite" className={firstError ? "error-text" : "muted"}>
                {firstError ?? `${draftCount} range${draftCount === 1 ? "" : "s"} set`}
              </output>
            </div>
            <div className="layout-dialog-actions">
              <DialogClose render={<Button type="button" size="sm" variant="outline" />}>Cancel</DialogClose>
              <Button type="submit" size="sm" disabled={Boolean(firstError) || disabled}>Apply filters</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
