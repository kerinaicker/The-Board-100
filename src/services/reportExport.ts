import type { EvaluationSession } from '../types/boardroom';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function safeFileSlug(name: string): string {
  return (name || 'the_board_100_pitch')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 48);
}

export function downloadSessionJson(session: EvaluationSession): void {
  const exportPayload = {
    platform: "Kerissa Naicker's THE BOARD 100 — Collective Intelligence AI Boardroom",
    footer: 'THE BOARD 100 | Conceived & Created by Kerissa Naicker',
    exportedAt: new Date().toISOString(),
    executionKind: session.executionKind,
    pitch: session.pitch,
    votingMetrics: session.votingMetrics,
    aureliusSynthesis: session.aurelius,
    debateSummary: session.debate?.summary,
    evaluations: Object.values(session.evaluations),
    failedAgentIds: session.failedAgentIds,
  };
  triggerDownload(
    `the_board_100_${safeFileSlug(session.pitch.name)}.json`,
    JSON.stringify(exportPayload, null, 2),
    'application/json',
  );
}

export function downloadVotingCsv(session: EvaluationSession): void {
  const headers = [
    'Agent ID',
    'Agent Name',
    'Department',
    'Professional Role',
    'Original Score',
    'Original Vote',
    'Revised Score',
    'Revised Vote',
    'Confidence',
    'Vote Reason',
  ];

  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = Object.values(session.evaluations).map((ev) =>
    [
      ev.agentId,
      ev.agentName,
      ev.department,
      ev.professionalRole,
      ev.overallScore,
      ev.vote,
      ev.revisedScore ?? '',
      ev.revisedVote ?? '',
      ev.confidence,
      ev.voteReason,
    ]
      .map(escapeCsv)
      .join(','),
  );

  const csv = [headers.join(','), ...rows].join('\n');
  triggerDownload(
    `the_board_100_votes_${safeFileSlug(session.pitch.name)}.csv`,
    csv,
    'text/csv;charset=utf-8;',
  );
}

export async function copyExecutiveSummary(session: EvaluationSession): Promise<boolean> {
  const m = session.votingMetrics;
  const lines = [
    "THE BOARD 100 — Collective Intelligence AI Boardroom",
    'An Original Concept by Kerissa Naicker',
    '',
    `Pitch: ${session.pitch.name} (${session.pitch.category})`,
    `Mode: ${session.mode.toUpperCase()} | Execution: ${session.executionKind === 'demonstration' ? 'DEMONSTRATION SAMPLE' : 'LIVE GEMINI EVALUATION'}`,
    `Verdict: ${m.verdictBand}`,
    `Votes: ${m.receivedVotes}/${m.expectedVotes} received (${m.approveCount} Approve, ${m.reviseCount} Revise, ${m.rejectCount} Reject)`,
    `Approval Rate: ${m.approvalPercentage}% | Average Score: ${m.averageScore}/100`,
    '',
    'AURELIUS Executive Summary:',
    session.aurelius?.executiveSummary || 'Executive synthesis pending.',
    '',
    'Chairperson Recommendation:',
    session.aurelius?.chairpersonRecommendation || 'Not yet generated.',
    '',
    'THE BOARD 100 | Conceived & Created by Kerissa Naicker',
  ];
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    return true;
  } catch {
    return false;
  }
}
