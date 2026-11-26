"use client";

import { Button } from "@/components/ui/button";
import { FieldLayoutDialog } from "@/components/field-layout-dialog";
import { workspaceColumns, type PlayerColumn } from "@/lib/player-columns";

export function PlayerColumnChooser({ columns, selected, onChange, disabled }: {
  columns: PlayerColumn[]; selected: string[]; onChange: (ids: string[]) => void; disabled: boolean;
}) {
  return (
    <FieldLayoutDialog kind="columns" fields={columns} selected={selected} onChange={onChange} disabled={disabled} lockedId="name"
      actions={<>
        <Button size="sm" variant="ghost" onClick={() => onChange([...new Set([...selected, ...columns.filter(column => column.roleId).map(column => column.id)])])}>All roles</Button>
        <Button size="sm" variant="ghost" onClick={() => onChange(selected.filter(id => !id.startsWith("role:")))}>Clear roles</Button>
        <Button size="sm" variant="ghost" onClick={() => onChange([...workspaceColumns])}>Reset view</Button>
      </>} />
  );
}
