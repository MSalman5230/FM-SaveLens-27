"use client";

import { useId, useMemo, useState, type SubmitEvent } from "react";
import { Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { roleFilterSections, validRoleMinimum, type RoleRatingFilter } from "@/lib/role-filter";
import { dutyLabel } from "@/lib/role-ratings";
import type { RoleDefinition } from "@/lib/scout-api";

export function RoleFilterDialog({ roles, value, onApply, disabled, label = "Filter by role rating", compact = false }: {
  roles: RoleDefinition[];
  value: RoleRatingFilter;
  onApply: (filter: RoleRatingFilter) => void;
  disabled: boolean;
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [draft, setDraft] = useState<RoleRatingFilter>(value);
  const matchId = useId();
  const sections = useMemo(() => roleFilterSections(roles, search), [roles, search]);
  const selected = Object.keys(draft.minimums);
  const appliedCount = Object.keys(value.minimums).length;
  const invalid = selected.some(id => !validRoleMinimum(draft.minimums[id]));

  function setMinimum(id: string, minimum: string | undefined) {
    setDraft(current => {
      const minimums = { ...current.minimums };
      if (minimum === undefined) delete minimums[id];
      else minimums[id] = minimum;
      return { ...current, minimums };
    });
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (invalid || disabled) return;
    const minimums = Object.fromEntries(selected.flatMap(id => roles.some(role => role.id === id) ? [[id, draft.minimums[id]]] : []));
    onApply({ ...draft, minimums });
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={next => {
      if (next) {
        setDraft(value);
        setSearch("");
        setSelectedOnly(false);
      }
      setOpen(next);
    }}>
      <DialogTrigger render={<Button type="button" variant="outline" className={compact ? "filter-control" : "edit-filters"} disabled={disabled} />}>
        {!compact && <Target size={16} />}{label}
        {appliedCount > 0 && <span className="attribute-filter-count" title={`${appliedCount} active role filters`}>{appliedCount}</span>}
      </DialogTrigger>
      <DialogContent className="field-layout-dialog role-filter-dialog">
        <DialogHeader className="layout-dialog-header">
          <DialogTitle>Filter by role rating</DialogTitle>
          <DialogDescription>Choose roles and set a minimum rating out of 100 for each. Leave the minimum blank to match any available score.</DialogDescription>
        </DialogHeader>
        <form className="attribute-range-form" noValidate onSubmit={submit}>
          <div className="role-filter-tools">
            <div className="attribute-range-tools">
              <Input type="search" aria-label="Search roles" placeholder="Search roles or positions…" value={search} onChange={event => setSearch(event.target.value)} />
              <Button type="button" size="sm" variant={selectedOnly ? "secondary" : "ghost"} aria-pressed={selectedOnly}
                onClick={() => setSelectedOnly(current => !current)}>Show selected</Button>
            </div>
            <RadioGroup aria-label="Match selected roles" className="role-filter-match" value={draft.match}
              onValueChange={match => setDraft(current => ({ ...current, match: match === "or" ? "or" : "and" }))}>
              <label htmlFor={`${matchId}-and`}><RadioGroupItem id={`${matchId}-and`} value="and" /> Match all roles (AND)</label>
              <label htmlFor={`${matchId}-or`}><RadioGroupItem id={`${matchId}-or`} value="or" /> Match any role (OR)</label>
            </RadioGroup>
          </div>
          <div className="role-filter-catalog">
            {sections.map(section => (
              <section className="role-filter-phase" key={section.id} aria-label={section.label}>
                <h3 className="role-phase-heading">{section.label}</h3>
                <div className="role-filter-groups">
                  {section.groups.map(group => {
                    const visible = selectedOnly ? group.roles.filter(role => Object.hasOwn(draft.minimums, role.id)) : group.roles;
                    if (!visible.length) return null;
                    return (
                      <fieldset className="layout-field-group" key={group.label}>
                        <legend>{group.label}</legend>
                        {visible.map(role => {
                          const checked = Object.hasOwn(draft.minimums, role.id);
                          const name = role.duty ? `${role.name} (${dutyLabel(role)})` : role.name;
                          return (
                            <div className="role-filter-row" key={role.id} data-selected={checked || undefined}>
                              <label className="role-filter-option">
                                <Checkbox checked={checked} onCheckedChange={on => setMinimum(role.id, on ? "" : undefined)} />
                                <span>{name}</span>
                              </label>
                              <span className="role-filter-positions">{role.positions?.join(" · ")}</span>
                              {checked && <Input type="number" min={0} max={100} step="0.1" placeholder="Min" value={draft.minimums[role.id]}
                                aria-label={`Minimum rating for ${name}, ${section.label}, ${group.label}`}
                                aria-invalid={!validRoleMinimum(draft.minimums[role.id]) || undefined}
                                onChange={event => setMinimum(role.id, event.target.value)} />}
                            </div>
                          );
                        })}
                      </fieldset>
                    );
                  })}
                  {!section.groups.some(group => group.roles.some(role => !selectedOnly || Object.hasOwn(draft.minimums, role.id)))
                    && <p className="layout-empty">No matching roles.</p>}
                </div>
              </section>
            ))}
          </div>
          <DialogFooter className="layout-dialog-footer attribute-range-footer">
            <div className="attribute-range-feedback">
              <Button type="button" size="sm" variant="ghost" disabled={!selected.length}
                onClick={() => setDraft(current => ({ ...current, minimums: {} }))}>Clear roles</Button>
              <output aria-live="polite" className={invalid ? "error-text" : "muted"}>
                {invalid ? "Enter a score from 0 to 100." : `${selected.length} selected`}
              </output>
            </div>
            <div className="layout-dialog-actions">
              <DialogClose render={<Button type="button" size="sm" variant="outline" />}>Cancel</DialogClose>
              <Button type="submit" size="sm" disabled={invalid || disabled}>Apply filters</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
