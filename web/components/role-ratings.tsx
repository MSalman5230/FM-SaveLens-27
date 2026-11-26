"use client";
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import type { Attribute, Detail, RoleDefinition, RolePhase, RoleRating } from '@/lib/scout-api';
import { fm27HybridSystemId } from '@/lib/rating-systems';
import { dutyLabel, eligiblePlayerRoles, formatRoleScore, groupedRoles, phaseLabel, rankedRoles, roleLabel, rolesForPhase, type RoleFamily } from '@/lib/role-ratings';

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
  const [phase, setPhase] = useState<RolePhase>(() => roles.find(role => role.id === initialRoleId)?.phase ?? 'ip');
  const [slot, setSlot] = useState('');
  const [expanded, setExpanded] = useState<string[]>(initialRoleId ? [initialRoleId] : []);
  const eligible = useMemo(() => eligiblePlayerRoles(roles, player.positionRatings), [roles, player.positionRatings]);
  const phaseRoles = rolesForPhase(eligible, phase);
  const slots = [...new Set(phaseRoles.flatMap(role => role.positions ?? []))].sort();
  const activeSlot = slots.includes(slot) ? slot : '';
  const rows = rankedRoles(rolesForPhase(phaseRoles, phase, activeSlot), player.roleRatings, search);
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
        <fieldset className="role-phase-switch" aria-label="Possession phase">
          {(['ip', 'oop'] as const).map(value => (
            <Button key={value} size="sm" variant={phase === value ? 'default' : 'outline'} aria-pressed={phase === value} onClick={() => setPhase(value)}>{phaseLabel[value]}</Button>
          ))}
        </fieldset>
        <select className="role-slot-select" aria-label="Filter role position" value={activeSlot} onChange={event => setSlot(event.target.value)}>
          <option value="">All positions</option>
          {slots.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
        <Input aria-label="Search role ratings" placeholder="Search FM27 roles…" value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      <p className="role-count" aria-live="polite">{rows.length} of {phaseRoles.length} {phaseLabel[phase]} profiles</p>
      <Accordion multiple value={expanded} onValueChange={setExpanded}>
        {rows.map(({ role, rating }) => (
          <AccordionItem key={role.id} value={role.id} className="role-item">
            <AccordionTrigger className="role-trigger">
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
      {!rows.length && <p className="role-model-note">No roles match these filters.</p>}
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
  const eligible = useMemo(() => eligiblePlayerRoles(roles, player.positionRatings), [roles, player.positionRatings]);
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
