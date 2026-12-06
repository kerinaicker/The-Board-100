import { DEPARTMENTS } from '../data/agents';
import type {
  AgentEvaluation,
  AgentStatus,
  DepartmentMetrics,
  VerdictBand,
  VotingMetrics,
} from '../types/boardroom';

export function resolveVerdictBand(approvalPercentage: number, isComplete: boolean, receivedVotes: number): VerdictBand {
  if (receivedVotes === 0 || (!isComplete && receivedVotes === 0)) {
    return 'Incomplete Evaluation';
  }
  if (approvalPercentage >= 80) return 'Strong Boardroom Approval';
  if (approvalPercentage >= 65) return 'Conditional Approval';
  if (approvalPercentage >= 50) return 'Requires Further Development';
  if (approvalPercentage >= 30) return 'Major Revision Required';
  return 'Boardroom Rejection';
}

export function calculateVotingMetrics(
  selectedAgentIds: string[],
  evaluations: Record<string, AgentEvaluation>,
  agentStatuses: Record<string, AgentStatus>,
  agentDepartmentLookup: Record<string, (typeof DEPARTMENTS)[number]>,
): VotingMetrics {
  const expectedVotes = selectedAgentIds.length;
  const evalList = selectedAgentIds
    .map((id) => evaluations[id])
    .filter((e): e is AgentEvaluation => Boolean(e));

  const receivedVotes = evalList.length;
  const failedCount = selectedAgentIds.filter((id) => agentStatuses[id] === 'failed').length;
  const pendingCount = Math.max(0, expectedVotes - receivedVotes - failedCount);

  let approveCount = 0;
  let reviseCount = 0;
  let rejectCount = 0;

  let origApprove = 0;
  let origRevise = 0;
  let origReject = 0;
  let revisedChangedCount = 0;
  let hasAnyRevised = false;

  let scoreSum = 0;
  let confHigh = 0;
  let confMed = 0;
  let confLow = 0;

  for (const ev of evalList) {
    if (ev.vote === 'APPROVE') origApprove++;
    else if (ev.vote === 'REVISE') origRevise++;
    else origReject++;

    const activeVote = ev.revisedVote || ev.vote;
    if (ev.revisedVote) {
      hasAnyRevised = true;
      if (ev.revisedVote !== ev.vote) revisedChangedCount++;
    }

    if (activeVote === 'APPROVE') approveCount++;
    else if (activeVote === 'REVISE') reviseCount++;
    else rejectCount++;

    const activeScore = typeof ev.revisedScore === 'number' ? ev.revisedScore : ev.overallScore;
    scoreSum += activeScore;

    if (ev.confidence >= 75) confHigh++;
    else if (ev.confidence >= 50) confMed++;
    else confLow++;
  }

  const approvalPercentage = receivedVotes > 0 ? Math.round((approveCount / receivedVotes) * 1000) / 10 : 0;
  const averageScore = receivedVotes > 0 ? Math.round((scoreSum / receivedVotes) * 10) / 10 : 0;
  const isComplete = expectedVotes > 0 && receivedVotes === expectedVotes;

  const departmentBreakdown: DepartmentMetrics[] = DEPARTMENTS.map((dept) => {
    const deptIds = selectedAgentIds.filter((id) => agentDepartmentLookup[id] === dept);
    const deptEvals = deptIds.map((id) => evaluations[id]).filter((e): e is AgentEvaluation => Boolean(e));
    const deptFailed = deptIds.filter((id) => agentStatuses[id] === 'failed').length;

    let dApp = 0;
    let dRev = 0;
    let dRej = 0;
    let dScoreSum = 0;

    for (const ev of deptEvals) {
      const v = ev.revisedVote || ev.vote;
      if (v === 'APPROVE') dApp++;
      else if (v === 'REVISE') dRev++;
      else dRej++;
      dScoreSum += typeof ev.revisedScore === 'number' ? ev.revisedScore : ev.overallScore;
    }

    const completedCount = deptEvals.length;
    return {
      department: dept,
      expectedCount: deptIds.length,
      completedCount,
      failedCount: deptFailed,
      approveCount: dApp,
      reviseCount: dRev,
      rejectCount: dRej,
      approvalPercentage: completedCount > 0 ? Math.round((dApp / completedCount) * 1000) / 10 : 0,
      averageScore: completedCount > 0 ? Math.round((dScoreSum / completedCount) * 10) / 10 : 0,
    };
  }).filter((d) => d.expectedCount > 0);

  return {
    expectedVotes,
    receivedVotes,
    failedCount,
    pendingCount,
    approveCount,
    reviseCount,
    rejectCount,
    approvalPercentage,
    averageScore,
    verdictBand: resolveVerdictBand(approvalPercentage, isComplete, receivedVotes),
    isComplete,
    confidenceDistribution: {
      high: confHigh,
      medium: confMed,
      low: confLow,
    },
    originalCounts: {
      approve: origApprove,
      revise: origRevise,
      reject: origReject,
    },
    revisedCounts: hasAnyRevised
      ? {
          approve: approveCount,
          revise: reviseCount,
          reject: rejectCount,
          changedCount: revisedChangedCount,
        }
      : undefined,
    departmentBreakdown,
  };
}
