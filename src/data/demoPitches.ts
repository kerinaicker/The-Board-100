import { AGENTS, DEPARTMENTS } from '../data/agents';
import type {
  AgentEvaluation,
  AgentPersona,
  AgentVote,
  AureliusSynthesis,
  PitchInput,
  VotingMetrics,
} from '../types/boardroom';

export const DEMO_PITCHES: PitchInput[] = [
  {
    id: 'demo-math-rural-sa',
    name: 'MobiMaths Rural',
    category: 'Educational project',
    description:
      'An AI-powered mathematics education platform built specifically for rural South African high school learners, delivering CAPS-aligned adaptive tutoring over ultra-low-bandwidth USSD, WhatsApp, and offline-first mobile micro-lessons in English, isiZulu, and Sesotho.',
    problem:
      'Thousands of rural learners face overcrowded classrooms, scarce specialist STEM teachers, unreliable mobile data, and expensive textbooks, contributing to persistently low matric mathematics pass rates.',
    solution:
      'A lightweight adaptive diagnostic and step-by-step problem tutor that runs offline on entry-level Android phones or via zero-rated WhatsApp text/audio threads, paired with weekly teacher mastery dashboards.',
    targetAudience: 'Grades 8–12 learners and public secondary schools across Limpopo, Eastern Cape, and KwaZulu-Natal.',
    industry: 'EdTech & Public Education',
    region: 'South Africa (Rural Provinces)',
    budget: 'R1,800,000 seed pilot budget',
    revenueModel:
      'B2G provincial school licences, corporate CSI sponsorships (tax-deductible), and an optional R29/month family premium tier.',
    competitors: 'Siyavula, Paper Video, Khan Academy, local WhatsApp study groups.',
    stage: 'Early prototype tested with 120 learners in two district schools.',
    vision: 'Ensure every rural learner has access to patient, personalised mathematics mastery regardless of school postcode.',
    additionalInfo: 'Offline caching compresses a full term of worked examples under 18 MB.',
    isDemoPitch: true,
    createdAt: '2026-12-01T09:00:00Z',
  },
  {
    id: 'demo-food-waste',
    name: 'HarvestSave',
    category: 'Social enterprise',
    description:
      'A smart food waste reduction marketplace connecting restaurants, bakeries, and supermarkets with nearby consumers for same-evening discounted surplus food bags, powered by predictive surplus-forecasting for kitchen managers.',
    problem:
      'Hospitality venues discard up to 20% of fresh daily inventory after peak hours while urban households face rising food inflation.',
    solution:
      'Merchants tap one button at 16:00 to list mystery surplus parcels at 50–65% off; AI demand forecasting predicts daily surplus to reduce over-ordering over time.',
    targetAudience: 'Urban commuters, university students, independent bakeries, and boutique grocers.',
    industry: 'FoodTech & Circular Economy',
    region: 'Major Metropolitan Centres (Cape Town, Johannesburg, London)',
    budget: 'R950,000',
    revenueModel: '22% marketplace commission per rescued parcel plus R499/month merchant waste-analytics SaaS.',
    competitors: 'Too Good To Go (Europe/US), Olio, standard food delivery apps.',
    stage: 'Concept validation & 18 merchant LOIs.',
    vision: 'Eliminate avoidable retail food waste across metropolitan food corridors.',
    additionalInfo: 'Includes cold-chain hygiene checklists and timed pickup windows to prevent dining-room crowding.',
    isDemoPitch: true,
    createdAt: '2026-12-01T09:05:00Z',
  },
  {
    id: 'demo-solar-charge',
    name: 'SunGrid Kiosk',
    category: 'Business opportunity',
    description:
      'Modular solar-powered mobile and battery charging stations deployed at commuter taxi ranks and rural trading posts in communities experiencing unreliable grid electricity and load shedding.',
    problem:
      'Frequent grid outages disconnect residents from mobile payments, remote schooling, emergency communication, and micro-enterprise operations.',
    solution:
      'Weatherproof LFP-battery solar lockers staffed by local micro-franchise operators who rent locker charging slots, swap portable power banks, and sell prepaid data/electricity.',
    targetAudience: 'Peri-urban commuters, informal traders, and off-grid households.',
    industry: 'Clean Energy & Micro-Infrastructure',
    region: 'Southern & East Africa',
    budget: 'R2,400,000 for 20 pilot kiosks',
    revenueModel: 'Pay-per-charge (R8–R15), daily power-bank deposits, and digital bill-payment commissions.',
    competitors: 'Petrol generators, informal shop charging, home solar kits.',
    stage: 'Hardware BOM finalised; 2 pilot sites negotiated.',
    vision: 'Build a resilient, community-owned decentralised clean-power retail network.',
    additionalInfo: 'IoT telemetry tracks battery state-of-health, tamper alerts, and daily cash reconciliation.',
    isDemoPitch: true,
    createdAt: '2026-12-01T09:10:00Z',
  },
  {
    id: 'demo-career-ai',
    name: 'TrajectoryLab',
    category: 'Product innovation',
    description:
      'An AI-powered personal career and skills development platform that maps live labour-market skill shifts against an individual’s verified project portfolio, generating micro-credential sprints and interview simulations.',
    problem:
      'Early-career professionals and mid-career switchers invest months in generic online courses that fail to close concrete employer skill gaps.',
    solution:
      'Role-gap diagnostics paired with real-world micro-projects, adaptive portfolio reviews, and industry-aligned readiness benchmarks.',
    targetAudience: 'Graduates, career switchers, and corporate L&D teams.',
    industry: 'HRTech & Workforce Upskilling',
    region: 'Global English-speaking markets',
    budget: '$120,000',
    revenueModel: '$19/month individual subscription + $15/seat/month enterprise L&D licensing.',
    competitors: 'Coursera, LinkedIn Learning, Udemy, traditional bootcamps.',
    stage: 'Beta web app with 400 waitlist sign-ups.',
    vision: 'Turn continuous upskilling from passive video watching into verifiable career mobility.',
    additionalInfo: 'Integrates GitHub, portfolio artefacts, and structured competency rubrics.',
    isDemoPitch: true,
    createdAt: '2026-12-01T09:15:00Z',
  },
];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildDemoEvaluationForAgent(pitch: PitchInput, agent: AgentPersona): AgentEvaluation {
  const seed = deterministicHash(`${pitch.id}:${pitch.name}:${agent.id}`);
  const riskBias =
    agent.riskTolerance === 'Conservative'
      ? -9
      : agent.riskTolerance === 'Measured'
        ? -4
        : agent.riskTolerance === 'Balanced'
          ? 2
          : agent.riskTolerance === 'Assertive'
            ? 5
            : 8;

  const deptBias: Record<string, number> = {
    'Investment Intelligence': 1,
    'Business Strategy': 3,
    'Financial Intelligence': -4,
    'Marketing and Brand': 4,
    'Customer Intelligence': 2,
    'Technology and Innovation': 2,
    'Legal and Ethics': -3,
    'Risk and Critical Intelligence': -8,
    'Leadership and Entrepreneurship': 4,
    'Future Intelligence': 6,
  };

  const completenessBonus =
    (pitch.revenueModel.trim() ? 3 : -4) +
    (pitch.budget.trim() ? 2 : -3) +
    (pitch.competitors.trim() ? 2 : -2) +
    (pitch.problem.trim() ? 3 : -3);

  const rawVariance = (seed % 23) - 11;
  const base = 66 + riskBias + (deptBias[agent.department] ?? 0) + completenessBonus + rawVariance;
  const overallScore = Math.max(22, Math.min(94, base));

  const vote: AgentVote =
    overallScore >= 71 ? 'APPROVE' : overallScore >= 49 ? 'REVISE' : 'REJECT';

  const confidence = Math.max(48, Math.min(92, 62 + (seed % 26)));

  const dim = (offset: number) =>
    Math.max(20, Math.min(96, overallScore + (((seed >> offset) % 15) - 7)));

  return {
    agentId: agent.id,
    agentName: agent.name,
    department: agent.department,
    professionalRole: agent.title,
    overallScore,
    vote,
    confidence,
    primaryStrengths: [
      `Clear core thesis in ${pitch.industry || pitch.category} addressing an identifiable pain point for ${pitch.targetAudience || 'target users'}.`,
      `Evaluated through ${agent.specialisation}: demonstrates credible value-creation mechanics when executed with focus.`,
    ],
    primaryWeaknesses: [
      `Key assumptions around ${pitch.revenueModel ? 'unit economics & retention' : 'revenue model & pricing'} require field evidence.`,
      `Execution risk in ${pitch.region || 'target market'} around distribution cost and onboarding friction.`,
    ],
    keyConcerns: [
      `${agent.title} concern: ${agent.evaluationCriteria[0]} has not yet been stress-tested against incumbent substitutes (${pitch.competitors || 'status quo'}).`,
    ],
    missingInformation: [
      'Verified customer willingness-to-pay cohorts and 90-day retention benchmarks.',
      'Detailed breakdown of customer acquisition cost vs lifetime contribution margin.',
    ],
    questionsForFounder: [
      `From the perspective of ${agent.title}, what single metric over the next 90 days proves ${pitch.name} works without subsidies?`,
    ],
    recommendedImprovements: [
      `De-risk ${agent.evaluationCriteria[1] || 'core execution'} with a tightly scoped 90-day pilot milestone before full capital commitment.`,
    ],
    voteReason: `[Demonstration Sample] ${agent.name} (${agent.title}, ${agent.riskTolerance} risk tolerance) scored ${overallScore}/100 and voted ${vote} based on ${agent.methodology}.`,
    assumptions: [
      'Demonstration mode evaluation: derived deterministically for interface preview without live Gemini API calls.',
      'Pitch claims are treated as unverified founder hypotheses.',
    ],
    uncertainty: 'Demonstration sample — run in Live Gemini Mode for deep bespoke AI analysis.',
    dimensionScores: {
      innovation: dim(1),
      marketDemand: dim(2),
      financialViability: dim(3),
      scalability: dim(4),
      technicalFeasibility: dim(5),
      competitiveAdvantage: dim(6),
      riskManagement: dim(7),
      customerValue: dim(8),
      sustainability: dim(9),
      executionReadiness: dim(10),
    },
    validated: true,
    validationWarnings: [],
    isDemoData: true,
  };
}

export function buildDemoAureliusSynthesis(
  pitch: PitchInput,
  metrics: VotingMetrics,
): AureliusSynthesis {
  return {
    executiveSummary: `[DEMONSTRATION MODE SYNTHESIS] Across ${metrics.receivedVotes} of ${metrics.expectedVotes} participating boardroom seats, "${pitch.name}" achieved a ${metrics.approvalPercentage}% approval rating with an average boardroom score of ${metrics.averageScore}/100, resulting in a programmatic verdict of "${metrics.verdictBand}". Strongest conviction came from Future Intelligence and Marketing, while Financial Intelligence and Risk & Critical Intelligence emphasised disciplined unit-economic proof.`,
    chairpersonRecommendation: `Proceed with a structured, milestone-gated validation sprint prior to scaling capital deployment. Focus immediately on proving repeatable customer acquisition and contribution margin stability in ${pitch.region || 'the initial launch market'}.`,
    departmentalFindings: metrics.departmentBreakdown.map(
      (d) => `${d.department}: ${d.approvalPercentage}% approval (avg ${d.averageScore}/100 across ${d.completedCount} seats).`,
    ),
    minorityObjections: [
      'Risk and Critical Intelligence seats warn that customer switching inertia and hidden operational overheads could compress early margins.',
      'Conservative financial reviewers highlight unverified payback assumptions and potential working-capital timing gaps.',
    ],
    establishedFacts: [
      `Submitted category: ${pitch.category}.`,
      `Stated stage: ${pitch.stage || 'Not specified'}.`,
      `Stated budget: ${pitch.budget || 'Not specified'}.`,
    ],
    unverifiedAssumptions: [
      'Target customer conversion rates and willingness to pay at proposed pricing tiers.',
      'Distribution partner throughput and competitive response timelines.',
    ],
    informationGaps: [
      'Cohort retention curves (Day 30 / Day 90) and fully-loaded CAC breakdown.',
      'Regulatory/compliance timeline and formal IP clearance where applicable.',
    ],
    practicalNextSteps: [
      'Run a 60-day paid pilot with 20–50 target users to capture real willingness-to-pay data.',
      'Model worst-case unit economics at 2x acquisition cost before committing fixed overheads.',
      'Address top legal/privacy checklists with qualified regional counsel.',
    ],
    swot: {
      strengths: [
        `Addresses a tangible, high-urgency problem in ${pitch.industry || pitch.category}.`,
        'Clear alignment between product concept and stated target audience.',
      ],
      weaknesses: [
        'Early-stage assumptions lack empirical cohort and unit-economic verification.',
        'Potential operational complexity during initial scaling.',
      ],
      opportunities: [
        'Strong ecosystem partnership leverage and underserved segment expansion.',
        'Data-driven product refinement creating compounding retention over time.',
      ],
      threats: [
        `Incumbent retaliation or status-quo inertia (${pitch.competitors || 'existing alternatives'}).`,
        'Macroeconomic budget tightening affecting customer adoption.',
      ],
    },
    marketOpportunityAssessment:
      'Strong conceptual demand alignment, though bottom-up addressable segment sizing and realistic serviceable capture rates must be validated through field trials.',
    financialAssumptions:
      `Proposed revenue model (${pitch.revenueModel || 'unspecified'}) requires explicit validation of gross margin after support, transaction, and infrastructure costs.`,
    technicalFeasibilityAssessment:
      'Technically achievable with disciplined MVP scoping; prioritise reliability, low-friction onboarding, and real-world environment resilience.',
    competitivePositioning:
      'Differentiation relies on execution focus and segment tailoring; defensibility must deepen via distribution lock-in or proprietary workflow data.',
    legalAndEthicalConsiderations:
      'Simulated governance flag: ensure data privacy compliance, transparent user terms, and sector-specific licensing review with qualified counsel.',
    riskRegister: [
      {
        risk: 'Customer acquisition cost exceeds initial lifetime contribution margin',
        severity: 'High',
        mitigation: 'Test organic/partner distribution wedges before scaling paid acquisition.',
      },
      {
        risk: 'Slow enterprise or institutional procurement cycles',
        severity: 'Medium',
        mitigation: 'Offer low-friction pilot agreements with clear 60-day ROI metrics.',
      },
      {
        risk: 'Operational bottlenecks during early growth',
        severity: 'Medium',
        mitigation: 'Standardise onboarding and automate exception monitoring early.',
      },
    ],
    customerSimulationSummary:
      'Simulated customer personas responded positively to problem relevance, while budget-conscious and sceptical personas demanded transparent pricing and immediate proof of value.',
    revisedBusinessConcept: `${pitch.name} sharpened around a single high-urgency beachhead segment, staged milestone pricing, and an asset-light distribution partnership model.`,
    implementationRoadmap: [
      {
        phase: 'Phase 1: Validation & Discovery',
        timeframe: 'Days 1–45',
        objectives: ['Validate pricing with 25 target buyers', 'Ship lean core workflow MVP'],
      },
      {
        phase: 'Phase 2: Controlled Pilot',
        timeframe: 'Days 46–120',
        objectives: ['Track retention & gross margin', 'Lock in 2 anchor distribution partners'],
      },
      {
        phase: 'Phase 3: Measured Scale',
        timeframe: 'Months 5–12',
        objectives: ['Expand adjacent geographies', 'Automate support & compliance workflows'],
      },
    ],
    assumptionsAndLimitations:
      'This Demonstration Mode report illustrates THE BOARD 100 analytical structure using deterministic sample data. AI personas are simulations and do not substitute for primary market research, financial audits, or legal counsel.',
    generatedAt: new Date().toISOString(),
  };
}

export function getDepartmentAgentSubset(countPerDept = 10): AgentPersona[] {
  return DEPARTMENTS.flatMap((dept) => AGENTS.filter((a) => a.department === dept).slice(0, countPerDept));
}
