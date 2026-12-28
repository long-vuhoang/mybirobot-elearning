/** Chỉ được import() từ players.tsx, vì kéo theo three.js. */
import type { PolicyPack, VerifyTask } from 'contracts';
import { useState } from 'react';
import { getPolicyShapes, getReplay, type PolicyReport, usePolicies, usePolicyReport, useVerify, useVoice } from '../../data/index.ts';
import { resultOfVerify, Verify } from '../../lab3d/index.ts';
import { LoadFailed } from '../../shell/index.ts';
import type { LessonPlayerProps } from './players.tsx';
import { useLabWiring } from './useLabWiring.tsx';

export function VerifyRoom({ id, again, opened }: LessonPlayerProps) {
  const lesson = useVerify(id), packs = usePolicies(), mine = packs.data?.find((pack) => pack.id === lesson.data?.policyId), report = usePolicyReport(mine), all = [lesson, packs, report];
  if (lesson.data && packs.data && mine && report.data) return <CheckRoom lesson={lesson.data} packs={packs.data} mine={mine} asked={report.data} again={again} opened={opened} />;
  return all.some(({ isError }) => isError) || (lesson.data && packs.data && !mine) ? <LoadFailed retry={() => { for (const one of all) if (one.isError) void one.refetch(); }} /> : null;
}

function CheckRoom({ lesson, packs, mine, asked, again, opened }: { lesson: VerifyTask; packs: PolicyPack[]; mine: PolicyPack; asked: PolicyReport; again: boolean; opened: boolean }) {
  const { onStars: _, onSubmit, ...wiring } = useLabWiring(lesson.id, again), voice = useVoice(), [shownId, show] = useState(mine.id), shown = packs.find(({ id }) => id === shownId) ?? mine, { data: report } = usePolicyReport(shown);
  return <Verify lesson={lesson} packs={packs} shown={shown} report={report} asked={asked} onShow={show} opened={opened} voice={voice} loadShapes={getPolicyShapes} loadReplay={getReplay} onSubmit={(payload) => onSubmit(payload, resultOfVerify)} {...wiring} />;
}
