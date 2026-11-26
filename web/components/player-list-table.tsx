"use client";
import { ArrowDown, ArrowUp, Star } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatBestRole, formatRoleScore, roleLabel } from '@/lib/role-ratings';
import type { PlayerColumn } from '@/lib/player-columns';
import type { Player, RoleDefinition } from '@/lib/scout-api';
import { formatPlayerMoney, formatReputation, formatWeeklyWage } from '@/lib/player-values';

export function PlayerListTable({ players, columns, roles, sort, direction, onSort, onOpen, selected, onSelect, shortlisted, onShortlist, shortlistDisabled }: {
  players: Player[]; columns: PlayerColumn[]; roles: RoleDefinition[]; sort: string; direction: string;
  onSort: (key: string) => void; onOpen: (id: number, roleId?: string) => void;
  selected: number | null; onSelect: (id: number) => void;
  shortlisted: ReadonlySet<number>; onShortlist: (uid: number) => void; shortlistDisabled: boolean;
}) {
  function cell(player: Player, column: PlayerColumn) {
    if (column.attributeKey) return player.attributes?.[column.attributeKey] ?? <span className="muted">—</span>;
    if (column.id === 'bestRoleRating') {
      const best = player.bestRole;
      const role = roles.find(role => role.id === best?.roleId);
      if (!best || !role) return <span className="muted" aria-label="Best role rating unavailable">—</span>;
      return <button className="role-table-score" title={`${roleLabel(role)} · View role ratings`}
        aria-label={`Best role rating: ${formatRoleScore(best.score)} out of 100, ${roleLabel(role)}. View role ratings for ${player.name}`}
        onClick={e => { e.stopPropagation(); onOpen(player.id, best.roleId); }}>{formatBestRole(best.score, role)}</button>;
    }
    if (column.roleId) {
      const score = player.roleScores?.[column.roleId];
      return <button className="role-table-score" title={score == null ? 'Rating unavailable — view role ratings' : 'View role ratings'}
        aria-label={`${column.label}: ${formatRoleScore(score)}${score == null ? ', rating unavailable' : ' out of 100'}. View role ratings for ${player.name}`}
        onClick={e => { e.stopPropagation(); onOpen(player.id, column.roleId); }}>{formatRoleScore(score)}</button>;
    }
    switch (column.id) {
      case 'name': return <button className="player-name" title={`Open player details for ${player.name}`} onClick={e => { e.stopPropagation(); onOpen(player.id); }}>{player.name}</button>;
      case 'age': return player.age;
      case 'club': return <span className={!player.club ? 'muted' : ''}>{player.club ?? 'Unavailable'}</span>;
      case 'nationalities': return <span className="nationality" title={player.nationalities.join(' · ')}>{player.nationalities[0]}{player.nationalities.length > 1 && <small> +{player.nationalities.length - 1}</small>}</span>;
      case 'positions': return <span className="positions">{player.positions.join(', ') || 'Unavailable'}</span>;
      case 'ca': return <span className="ca">{player.ca}</span>;
      case 'ipFit':
      case 'oopFit': return formatRoleScore(player[column.id]);
      case 'currentReputation':
      case 'homeReputation':
      case 'worldReputation': {
        const value = formatReputation(player[column.id]);
        return <span className={value === '—' ? 'muted' : 'number'} title={value === '—' ? `${column.label} unavailable` : `${value} / 10,000`}>{value}</span>;
      }
      case 'askingPrice':
      case 'marketValue': {
        const value = formatPlayerMoney(player[column.id]);
        return <span className={value.text === '—' ? 'muted' : 'number'} title={value.title}>{value.text}</span>;
      }
      case 'weeklyWage': {
        const value = formatWeeklyWage(player.weeklyWage);
        return <span className={value.text === '—' ? 'muted' : 'number'} title={value.title}>{value.text}</span>;
      }
      case 'pa': return player.pa;
    }
  }
  return (
    <Table>
      <TableHeader>
        <TableRow><TableHead className="shortlist-cell"><Star size={14} aria-label="Shortlist" /></TableHead>{columns.map(column => (
          <TableHead key={column.id} className={column.roleId || ['bestRoleRating', 'ipFit', 'oopFit'].includes(column.id) ? 'player-column-role' : column.id === 'name' ? 'player-column-name' : ''}
            aria-sort={column.sort && sort === column.sort ? direction === 'asc' ? 'ascending' : 'descending' : undefined}>
            {column.sort ? <button className="sort-button" onClick={() => onSort(column.sort!)} aria-label={`Sort by ${column.label}`}>
              <span title={column.description}>{column.label}{(column.roleId || ['bestRoleRating', 'ipFit', 'oopFit'].includes(column.id)) && <small>/ 100</small>}{['ca', 'pa'].includes(column.id) && <small className="ability-scale"> /200</small>}</span>
              {sort === column.sort && (direction === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}
            </button> : column.label}
          </TableHead>
          ))}</TableRow>
      </TableHeader>
      <TableBody>{players.map(player => (
        <TableRow key={player.id} onClick={() => onSelect(player.id)} onDoubleClick={() => onOpen(player.id)}
          data-selected={selected === player.id || undefined} className="player-row">
          <TableCell className="shortlist-cell">
            <button type="button" className="shortlist-star" aria-label={shortlisted.has(player.uid) ? `Remove ${player.name} from shortlist` : `Add ${player.name} to shortlist`}
              title={shortlisted.has(player.uid) ? 'Remove from shortlist' : 'Add to shortlist'} disabled={shortlistDisabled}
              aria-pressed={shortlisted.has(player.uid)}
              onClick={event => { event.stopPropagation(); onShortlist(player.uid); }}
              onDoubleClick={event => event.stopPropagation()}>
              <Star size={16} fill={shortlisted.has(player.uid) ? 'currentColor' : 'none'} />
            </button>
          </TableCell>
          {columns.map(column => <TableCell key={column.id} className={column.id === 'name' ? 'player-column-name' : !['club', 'nationalities', 'positions'].includes(column.id) ? 'number' : ''}>{cell(player, column)}</TableCell>)}
        </TableRow>
      ))}</TableBody>
    </Table>
  );
}
