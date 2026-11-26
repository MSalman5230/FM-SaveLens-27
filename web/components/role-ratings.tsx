"use client";
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import type { Attribute, Detail, RoleDefinition, RoleRating } from '@/lib/scout-api';
import { fm27HybridSystemId } from '@/lib/rating-systems';
import { dutyLabel, eligiblePlayerRoles, formatRoleScore, groupedRoles, phaseRatingColumns, roleLabel, type RoleFamily } from '@/lib/role-ratings';

function PositionRoles({ name, families, initialRoleId }: {
  name: string;
  families: RoleFamily[];
  initialRoleId: string;
}) {
  const [collapsed, setCollapsed] = useState<string[]>([]);
  return (
    <section className="role-position-group" aria-label={name}>
      <h3>{name}</h3>
      <Accordion multiple value={families.filter(family => !collapsed.includes(family.id)).map(family => family.id)}
        onValueChange={expanded => setCollapsed(previous => [
          ...previous.filter(id => !families.some(family => family.id === id)),
          ...families.filter(family => !expanded.includes(family.id)).map(family => family.id),
        ])}>
        {families.map(family => (
          <AccordionItem key={family.id} value={family.id} className="role-item">
            <AccordionTrigger className="role-trigger">
              <span className="role-name">{family.name}<small>{family.rows.length} {family.rows.length === 1 ? 'duty' : 'duties'}</small></span>
            </AccordionTrigger>
            <AccordionContent>
              <ul className="role-duties" aria-label={`${family.name} duty ratings`}>
                {family.rows.map(({ role, rating }) => (
                  <li key={role.id} className="role-duty" data-selected={role.id === initialRoleId || undefined}>
                    <span className="role-duty-name">{dutyLabel(role)}
                      {role.id === initialRoleId && <small>Selected role</small>}
                    </span>
                    <span className="role-score" aria-label={`${roleLabel(role)}: ${rating?.score != null ? `${formatRoleScore(rating.score)} out of 100` : 'Rating unavailable'}`}>
                      {formatRoleScore(rating?.score)}
                    </span>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

type Props = {
  player: Detail;
  roles: RoleDefinition[];
  initialRoleId: string;
  systemName: string;
  attributes: Attribute[];
};

function PhaseRoleRatings({ player, roles, initialRoleId, systemName, attributes }: Props) {
  const [search, setSearch] = useState('');
  const [slot, setSlot] = useState('');
  const eligible = useMemo(() => eligiblePlayerRoles(roles, player.positionRatings, initialRoleId), [roles, player.positionRatings, initialRoleId]);
  const slots = [...new Set(eligible.flatMap(role => role.phase ? role.positions ?? [] : []))].sort();
  const columns = phaseRatingColumns(eligible, player.roleRatings, search, slot);
  const initialPhase = eligible.find(role => role.id === initialRoleId)?.phase;
  const labels = new Map(attributes.map(attribute => [attribute.key, attribute.label]));
  function tier(label: string, keys: string[]) {
    return <div className="phase-role-tier">
      <h4>{label}</h4>
      {keys.length ? <ul>{keys.map(key => <li key={key}>{labels.get(key) ?? key} <b>{player.attributes[key] ?? '—'}</b></li>)}</ul> : <p>None highlighted</p>}
    </div>;
  }
  return (
    <section className="role-ratings" aria-label="FM27 role ratings">
      <p className="role-model-note"><strong>{systemName}</strong> · Attribute fit out of 100. Position familiarity is separate.</p>
      {player.systemId === fm27HybridSystemId && <p className="role-model-note">This hybrid uses FM24 match-test evidence and FM27 role highlights.</p>}
      <div className="role-search">
        <Input type="search" aria-label="Search role ratings" placeholder="Search roles in both phases…" value={search} onChange={event => setSearch(event.target.value)} />
        <select className="role-slot-select" aria-label="Filter role position" value={slot} onChange={event => setSlot(event.target.value)}>
          <option value="">All positions</option>
          {slots.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </div>
      <div className="player-role-columns">
        {columns.map(({ phase, label, total, rows }) => (
          <section className="player-role-phase" key={phase} aria-label={label}>
            <header className="role-phase-heading">
              <h3>{label}</h3>
              <span className="role-count" aria-live="polite">{rows.length === total ? `${total} roles` : `${rows.length} of ${total}`}</span>
            </header>
            <Accordion multiple defaultValue={phase === initialPhase ? [initialRoleId] : []}>
              {rows.map(({ role, rating }) => (
                <AccordionItem key={role.id} value={role.id} className="role-item">
                  <AccordionTrigger className="role-trigger" title={roleLabel(role)}>
                    <span className="role-name">{role.name}<small>{role.role.toUpperCase()} · {role.positions?.join(' / ')}</small></span>
                    <span className="role-score" aria-label={rating?.score == null ? 'Rating unavailable' : `${formatRoleScore(rating.score)} out of 100`}>{formatRoleScore(rating?.score)}</span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <HybridComponents rating={rating} />
                    <div className="phase-role-tiers">
                      {tier('Key attributes', role.keyAttributes)}
                      {tier('Preferable attributes', role.preferableAttributes)}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            {!rows.length && <p className="role-phase-empty">{total ? 'No matching roles.' : 'No roles for this phase.'}</p>}
          </section>
        ))}
      </div>
      <p className="role-model-note">Highlights are from FM27. These scores are SaveLens estimates, not in-game stars.</p>
    </section>
  );
}

function HybridComponents({ rating }: { rating?: RoleRating }) {
  if (!rating?.components) return null;
  const { testingScore, roleScore } = rating.components;
  return (
    <p className="role-model-note phase-role-breakdown">
      70% × FM-Arena testing ({formatRoleScore(testingScore)}) + 30% × highlighted role fit ({formatRoleScore(roleScore)})
    </p>
  );
}

export function RoleRatings(props: Props) {
  return props.roles.some(role => role.phase) ? <PhaseRoleRatings {...props} /> : <LegacyRoleRatings {...props} />;
}

function LegacyRoleRatings({ player, roles, initialRoleId, systemName }: Props) {
  const [search, setSearch] = useState('');
  const eligible = useMemo(() => eligiblePlayerRoles(roles, player.positionRatings, initialRoleId), [roles, player.positionRatings, initialRoleId]);
  const groups = useMemo(() => groupedRoles(eligible, player.roleRatings, search), [eligible, player.roleRatings, search]);
  const count = groups.reduce((total, group) => total + group.families.reduce((sum, family) => sum + family.rows.length, 0), 0);
  return (
    <section className="role-ratings" aria-label="SaveLens role ratings">
      <p className="role-model-note"><strong>{systemName}</strong> · Role ratings out of 100. Position familiarity is separate.</p>
      <div className="role-search">
        <Input aria-label="Search role ratings" placeholder="Search roles and duties…" value={search} onChange={e => setSearch(e.target.value)} />
        {search && <Button variant="outline" onClick={() => setSearch('')}>Show all roles</Button>}
      </div>
      <p className="role-count" aria-live="polite">{count} of {eligible.length} profiles · role families ranked by best score within each position · / 100</p>
      {groups.map(group => <PositionRoles key={group.name} {...group} initialRoleId={initialRoleId} />)}
      {!count && <p className="role-model-note">{search ? 'No roles match this search.' : 'No role profiles are available for this player.'}</p>}
      <p className="role-model-note">A dash means the rating is unavailable. Scores do not reproduce coach stars or predict match performance. Automatic duties use the applicable Defend, Support, or Attack profile.</p>
    </section>
  );
}
