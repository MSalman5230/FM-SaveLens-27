'use client';

import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AttributeFilterDialog } from '@/components/attribute-filter-dialog';
import { FieldLayoutDialog } from '@/components/field-layout-dialog';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { toolbarFields } from '@/lib/filter-toolbar';
import type { AttributeRanges } from '@/lib/attribute-filters';
import type { Attribute } from '@/lib/scout-api';

export function FilterControl({ label, value, disabled, children }: {
  label: string; value: string; disabled: boolean; children: ReactNode;
}) {
  return <Popover>
    <PopoverTrigger render={<Button variant="outline" type="button" className="filter-control" disabled={disabled} />}>
      <span>{label}</span><b>{value}</b><ChevronDown size={14} />
    </PopoverTrigger>
    <PopoverContent align="start" className="toolbar-popover">
      <PopoverTitle>{label}</PopoverTitle>
      {children}
    </PopoverContent>
  </Popover>;
}

export function FilterToolbar({ visible, onChange, renderField, roleFilter, active, onReset, disabled, attributes, ranges, onApplyRanges }: {
  visible: string[]; onChange: (ids: string[]) => void;
  renderField: (field: typeof toolbarFields[number]) => ReactNode;
  roleFilter: ReactNode;
  active: number; onReset: () => void; disabled: boolean;
  attributes: Attribute[]; ranges: AttributeRanges; onApplyRanges: (ranges: AttributeRanges) => void;
}) {
  const shown = visible.flatMap(id => toolbarFields.filter(field => field.id === id));
  return <section className="workspace-filters" aria-label="Player filters">
    <div className="filter-toolbar">
      {shown.map(field => <div key={field.id}>{renderField(field)}</div>)}
      <div className="filter-edit-actions">
        <FieldLayoutDialog kind="filters" fields={toolbarFields} selected={visible} onChange={onChange} disabled={disabled} />
        <AttributeFilterDialog attributes={attributes} ranges={ranges} onApply={onApplyRanges} disabled={disabled || !attributes.length} />
        {roleFilter}
      </div>
      {active > 0 && <Button variant="ghost" size="sm" type="button" onClick={onReset}>Reset filters</Button>}
    </div>
  </section>;
}
