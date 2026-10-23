/**
 * Outside In, emotion definition schema (fixed layer v1.2.0)
 *
 * Rule. Only evidence backed claims are allowed.
 * There is no designAssumption tier, so the type system cannot hold one.
 * Where evidence is missing the field is null and the gap is listed in evidenceGaps.
 *
 * Layers
 * 1. identity   Ekman 1992 family theme, Ekman family words, Johnson Laird and Oatley basic mode words
 * 2. appraisal  how it reads an event: certainty, control locus, attribution
 * 3. tendencies what that reading does to judgment
 * 4. function   why the perspective is useful
 */

export type EmotionId = 'joy' | 'sadness' | 'fear' | 'disgust' | 'anger';

/** primary = original scholarly source, secondary = non scholarly source or the authors' own functional hypothesis */
export type EvidenceTier = 'primary' | 'secondary';

export type SourceId =
  | 'ekman1992'
  | 'johnsonLairdOatley1989'
  | 'keltnerEkman2015'
  | 'todd2015'
  | 'ellsworthSmith1988'
  | 'lernerKeltner2001'
  | 'keltnerEllsworthEdwards1993'
  | 'insideOutWiki';

export type VerificationStatus = 'fullTextRead' | 'fetchedSummary' | 'secondhand' | 'unverified';

export interface SourceRecord {
  id: SourceId;
  citation: string;
  status: VerificationStatus;
  note?: string;
}

/** sources lists DIRECT evidence only. A paper that merely cites a finding does not count. */
export interface Claim<T> {
  value: T;
  tier: EvidenceTier;
  sources: SourceId[];
  note?: string;
}

export type Certainty = 'low' | 'high';
export type ControlLocus = 'situation' | 'individual';
export type Attribution = 'situation' | 'otherPerson' | 'self';
export type RiskEstimate = 'pessimistic' | 'optimistic';

export interface EmotionDefinition {
  id: EmotionId;
  displayName: string;
  identity: {
    familyTheme: Claim<string>;
    /** only Ekman's own lists (enjoyment, anger). null where he gives none */
    ekmanFamily: Claim<string[]> | null;
    /** words the authors classify under this basic mode, for the agent vocabulary */
    basicModeWords: Claim<string[]>;
  };
  /** null means no evidence gathered yet, not neutral */
  appraisal: {
    certainty: Claim<Certainty> | null;
    controlLocus: Claim<ControlLocus> | null;
    attribution: Claim<Attribution> | null;
  };
  tendencies: {
    riskEstimate: Claim<RiskEstimate> | null;
    causalJudgment: Claim<string> | null;
    otherMindReading: Claim<string> | null;
  };
  function: Claim<string>;
  related: Claim<EmotionId[]> | null;
  /** known holes, written for researchers, never rendered into prompts */
  evidenceGaps: string[];
}

/** Personal layer from the speech bubble UI. It may change voice only. */
export interface PersonalVoice {
  emotionId: EmotionId;
  scenarioId: string; // neutral calibration scenario, never the user's real event
  bubbleText: string;
}

export const DEFINITION_VERSION = '1.2.0';

export const SOURCES: Record<SourceId, SourceRecord> = {
  ekman1992: {
    id: 'ekman1992',
    citation: 'Ekman, P. (1992). An argument for basic emotions. Cognition and Emotion, 6(3/4), 169 to 200.',
    status: 'fullTextRead',
    note: 'Goal based statements on page 171 are Stein and Trabasso, quoted by Ekman.',
  },
  johnsonLairdOatley1989: {
    id: 'johnsonLairdOatley1989',
    citation: 'Johnson-Laird, P. N., and Oatley, K. (1989). The language of emotions: An analysis of a semantic field. Cognition and Emotion, 3(2), 81 to 123.',
    status: 'fullTextRead',
    note: 'Theory driven semantic analysis of 590 English words, based on the authors judgments, not experimental data.',
  },
  keltnerEkman2015: {
    id: 'keltnerEkman2015',
    citation: 'Keltner, D., and Ekman, P. (2015). The science of Inside Out. The New York Times (Op-Ed).',
    status: 'fullTextRead',
  },
  todd2015: {
    id: 'todd2015',
    citation:
      'Todd, A. R., Forstmann, M., Burgmer, P., Brooks, A. W., and Galinsky, A. D. (2015). Anxious and egocentric. J. Exp. Psychol. General, 144(2), 374 to 391.',
    status: 'fullTextRead',
    note: 'Incidental emotion, lab tasks, group averages. Tested anxiety, anger, disgust, surprise, pride, neutral. Sadness and joy untested.',
  },
  ellsworthSmith1988: {
    id: 'ellsworthSmith1988',
    citation:
      'Ellsworth, P. C., and Smith, C. A. (1988). From appraisal to emotion: Differences among unpleasant feelings. Motivation and Emotion, 12(3), 271 to 302.',
    status: 'fullTextRead',
    note: 'Unpleasant recalled events, 240 undergraduates, mostly emotion blends. Disgust items merged into the anger scale. Happiness scale dropped.',
  },
  lernerKeltner2001: {
    id: 'lernerKeltner2001',
    citation: 'Lerner, J. S., and Keltner, D. (2001). Fear, anger, and risk. JPSP, 81, 146 to 159.',
    status: 'fetchedSummary',
    note: 'Abstract level reading. Read the full text before quoting numbers.',
  },
  keltnerEllsworthEdwards1993: {
    id: 'keltnerEllsworthEdwards1993',
    citation: 'Keltner, D., Ellsworth, P. C., and Edwards, K. (1993). Beyond simple pessimism. JPSP, 64, 740 to 752.',
    status: 'fetchedSummary',
    note: 'Abstract level reading. Studies agency, not certainty or control.',
  },
  insideOutWiki: {
    id: 'insideOutWiki',
    citation: 'Inside Out Wiki, Emotions page (fan edited).',
    status: 'fetchedSummary',
    note: 'Secondary. Film purpose statements only.',
  },
};

/** Not used in v1.2. Bring them in only after the original text is read. */
export const PENDING_SOURCES: string[] = [
  'Smith and Ellsworth (1985), original not read',
  'Tiedens and Linton (2001), published emotion lists not checked',
  'Converse et al. (2008), known only through Todd 2015',
  'Rozin line of work on moral disgust, not yet searched',
];

/** Why the system is built this way. Each statement carries its own sources. */
export const DESIGN_RATIONALE: { statement: string; sources: SourceId[] }[] = [
  {
    statement:
      'Five emotions. Johnson Laird and Oatley analysed 590 English emotion words and found each devolves onto five basic modes (happiness, sadness, fear, anger, disgust). Ekman notes that this list equals the group sharing his nine characteristics. Keltner and Ekman report that the film kept five characters because the story could carry only five or six.',
    sources: ['johnsonLairdOatley1989', 'ekman1992', 'keltnerEkman2015'],
  },
  {
    statement:
      'Surprise is left out. Johnson Laird and Oatley treat surprise as a reaction to an unexpected event that can precede any of the five modes. Ekman lists surprise among his basic emotions but notes its signal evidence is weaker. Todd found that surprise raised egocentrism like anxiety, so the omission is a limitation to report.',
    sources: ['johnsonLairdOatley1989', 'ekman1992', 'todd2015'],
  },
  {
    statement:
      'Five perspectives at once. In recalled unpleasant events only 6.3 percent of 240 participants reported a single unblended emotion, and the mean was 3.90 emotions per person.',
    sources: ['ellsworthSmith1988'],
  },
  {
    statement:
      'Fear stands in for anxiety. Johnson Laird and Oatley list anxious under the fear mode and note that basic emotions can be felt intensely for no apparent reason, as in free floating anxiety. Todd defines anxiety as encompassing fear and related states, while noting that some theorists keep them distinct.',
    sources: ['johnsonLairdOatley1989', 'todd2015'],
  },
  {
    statement:
      'Definitions describe conditions and tendencies, not the feeling itself. Johnson Laird and Oatley argue that words for basic emotions have no internal semantics, so a definition built from causes and consequences conveys when someone is likely to feel it but not what it feels like. This is why a personal voice layer is kept separate.',
    sources: ['johnsonLairdOatley1989'],
  },
  {
    statement:
      'Theme and variations. Ekman describes each emotion as a family with a core theme and variations shaped by individual differences, learning, and the occasion. The fixed layer is the theme and the personal layer is the variation.',
    sources: ['ekman1992'],
  },
];

export const DEFINITIONS_V1: Record<EmotionId, EmotionDefinition> = {
  joy: {
    id: 'joy',
    displayName: 'Joy',
    identity: {
      familyTheme: {
        value: 'A goal is attained or maintained.',
        tier: 'primary',
        sources: ['ekman1992'],
        note: 'Stein and Trabasso, quoted by Ekman. Ekman calls the family enjoyment.',
      },
      ekmanFamily: {
        value: ['amusement', 'relief', 'sensory pleasure', 'pride in achievement', 'excitement', 'satisfaction', 'contentment'],
        tier: 'primary',
        sources: ['ekman1992'],
      },
      basicModeWords: {
        value: ['light-hearted', 'carefree', 'happy', 'high', 'euphoric', 'ecstatic', 'cheered', 'enjoyment', 'glad', 'delight', 'overjoyed'],
        tier: 'primary',
        sources: ['johnsonLairdOatley1989'],
        note: 'Tables 1 and 3.',
      },
    },
    appraisal: { certainty: null, controlLocus: null, attribution: null },
    tendencies: { riskEstimate: null, causalJudgment: null, otherMindReading: null },
    function: {
      value: 'Supports well being and happiness of the person.',
      tier: 'secondary',
      sources: ['insideOutWiki'],
    },
    related: null,
    evidenceGaps: [
      'No appraisal or judgment evidence collected yet.',
      'Ekman notes that positive emotions lack a distinct signal.',
      'Ellsworth and Smith 1988 dropped the happiness scale because participants almost never reported it.',
    ],
  },

  sadness: {
    id: 'sadness',
    displayName: 'Sadness',
    identity: {
      familyTheme: {
        value: 'Loss of a significant person or object, or failure to attain or maintain a goal.',
        tier: 'primary',
        sources: ['ekman1992'],
        note: 'Loss of a significant other is Boucher (1983), quoted by Ekman.',
      },
      ekmanFamily: null,
      basicModeWords: {
        value: ['wistful', 'gloomy', 'sad', 'melancholic', 'depressed', 'wretched', 'dejection', 'sorrow', 'heart-broken', 'inconsolable', 'desolate'],
        tier: 'primary',
        sources: ['johnsonLairdOatley1989'],
        note: 'Tables 1 and 3.',
      },
    },
    appraisal: {
      certainty: null,
      controlLocus: {
        value: 'situation',
        tier: 'primary',
        sources: ['ellsworthSmith1988', 'keltnerEllsworthEdwards1993'],
        note: 'Situational control predicted sadness in both studies. Ellsworth and Smith suggest the real central appraisal may be uncontrollability or helplessness rather than impersonal circumstance itself.',
      },
      attribution: {
        value: 'situation',
        tier: 'primary',
        sources: ['keltnerEllsworthEdwards1993', 'ellsworthSmith1988'],
      },
    },
    tendencies: {
      riskEstimate: null,
      causalJudgment: {
        value: 'Rates negative events as more likely and more responsibly caused by situational forces than by people.',
        tier: 'primary',
        sources: ['keltnerEllsworthEdwards1993'],
      },
      otherMindReading: null,
    },
    function: {
      value: 'Highlights what was lost and why it mattered, raises arousal, and draws comfort and help from other people.',
      tier: 'primary',
      sources: ['keltnerEkman2015', 'ellsworthSmith1988'],
      note: 'Ellsworth and Smith frame sadness as an appeal for support when the person is helpless, a functional hypothesis. Keltner and Ekman criticise the film for showing sadness as a drag.',
    },
    related: {
      value: ['fear', 'anger'],
      tier: 'primary',
      sources: ['ellsworthSmith1988', 'johnsonLairdOatley1989'],
      note: 'Sadness and fear co-occurred strongly in recalled events. Johnson Laird and Oatley analyse distress as sadness or fear, and frustration or chagrin as sadness or anger.',
    },
    evidenceGaps: ['Certainty profile unknown.', 'No perspective taking evidence (Todd did not test sadness).'],
  },

  fear: {
    id: 'fear',
    displayName: 'Fear',
    identity: {
      familyTheme: {
        value: 'Physical or psychological harm, and the expectation of failure to achieve a goal.',
        tier: 'primary',
        sources: ['ekman1992'],
        note: 'Harm antecedent is Ekman and Friesen (1975). Goal failure is Stein and Trabasso.',
      },
      ekmanFamily: null,
      basicModeWords: {
        value: ['timid', 'tense', 'anxious', 'fearful', 'panicky', 'craven', 'apprehension', 'consternation', 'afraid', 'panic', 'terror'],
        tier: 'primary',
        sources: ['johnsonLairdOatley1989'],
        note: 'Tables 1 and 3. Anxious sits under the fear mode, and free floating anxiety is named as a basic emotion felt for no apparent reason. Todd treats anxiety as encompassing fear, apprehension, nervousness, tension, and worry. Ekman classes apprehension as a mood.',
      },
    },
    appraisal: {
      certainty: {
        value: 'low',
        tier: 'primary',
        sources: ['todd2015', 'lernerKeltner2001', 'ellsworthSmith1988'],
        note: 'Uncertainty predicted fear in Ellsworth and Smith, but directly manipulating certainty did not significantly raise fear. Uncertainty about the current situation related more to fear than predictability did.',
      },
      controlLocus: { value: 'situation', tier: 'primary', sources: ['lernerKeltner2001'] },
      attribution: null,
    },
    tendencies: {
      riskEstimate: { value: 'pessimistic', tier: 'primary', sources: ['lernerKeltner2001'] },
      causalJudgment: null,
      otherMindReading: {
        value:
          'Relies more on its own perspective and privileged knowledge, and has more difficulty setting its own view aside when inferring what others see or believe.',
        tier: 'primary',
        sources: ['todd2015'],
        note: 'Scope is incidental anxiety, lab tasks, group averages. Uncertainty explained the effect in part. Integral emotion about a real event is untested.',
      },
    },
    function: {
      value: 'Protects safety and raises awareness of potential danger.',
      tier: 'secondary',
      sources: ['insideOutWiki', 'ellsworthSmith1988'],
      note: 'Ellsworth and Smith frame fear as preparing the person to flee danger, a functional hypothesis.',
    },
    related: {
      value: ['sadness'],
      tier: 'primary',
      sources: ['ellsworthSmith1988', 'johnsonLairdOatley1989'],
    },
    evidenceGaps: ['Attribution profile unknown.', 'Equating anxiety with fear is a convention, not a settled fact.'],
  },

  disgust: {
    id: 'disgust',
    displayName: 'Disgust',
    identity: {
      familyTheme: {
        value: 'Something offensive to taste or smell, literally or metaphorically.',
        tier: 'primary',
        sources: ['ekman1992'],
        note: 'Ekman discusses extension to socially distasteful events through Allport. Moral disgust needs further literature.',
      },
      ekmanFamily: null,
      basicModeWords: {
        value: ['queasy', 'nausea', 'disgust', 'sick', 'dislike', 'hate', 'scorn', 'loathe'],
        tier: 'primary',
        sources: ['johnsonLairdOatley1989'],
        note: 'Tables 1 to 3. Dislike, hate, scorn, and loathe are emotional relations placed under the disgust mode. Hatred is often expressed in anger, but the authors say that link is contingent.',
      },
    },
    appraisal: { certainty: null, controlLocus: null, attribution: null },
    tendencies: {
      riskEstimate: null,
      causalJudgment: null,
      otherMindReading: {
        value: 'Did not increase egocentrism compared with neutral when taking another person spatial perspective.',
        tier: 'primary',
        sources: ['todd2015'],
        note: 'Experiment 2 only. Not tested on conceptual perspective taking.',
      },
    },
    function: {
      value: 'Prevents being poisoned physically or socially and shapes taste by being critical of desires.',
      tier: 'secondary',
      sources: ['insideOutWiki'],
    },
    related: {
      value: ['anger'],
      tier: 'primary',
      sources: ['ellsworthSmith1988', 'johnsonLairdOatley1989'],
      note: 'Disgust and frustration items loaded on the anger factor and were merged into one anger scale.',
    },
    evidenceGaps: [
      'No appraisal profile that separates disgust from anger in the sources read so far.',
      'Moral and social disgust need additional literature.',
    ],
  },

  anger: {
    id: 'anger',
    displayName: 'Anger',
    identity: {
      familyTheme: {
        value: 'An agent causes the loss of a goal.',
        tier: 'primary',
        sources: ['ekman1992'],
        note: 'Stein and Trabasso, quoted by Ekman.',
      },
      ekmanFamily: {
        value: ['annoyance', 'fury', 'resentment', 'outrage'],
        tier: 'primary',
        sources: ['ekman1992'],
      },
      basicModeWords: {
        value: ['grouchy', 'touchy', 'irritable', 'angry', 'irascible', 'splenetic', 'disgruntled', 'miffed', 'indignant', 'cross', 'furious'],
        tier: 'primary',
        sources: ['johnsonLairdOatley1989'],
        note: 'Tables 1 and 3.',
      },
    },
    appraisal: {
      certainty: {
        value: 'high',
        tier: 'primary',
        sources: ['lernerKeltner2001', 'todd2015'],
        note: 'High relative to fear or anxiety. Ellsworth and Smith treat certainty as a subsidiary appraisal for anger. Other agency is the diagnostic one. In Todd Experiment 4A angry participants were still more uncertain than neutral ones.',
      },
      controlLocus: { value: 'individual', tier: 'primary', sources: ['lernerKeltner2001'] },
      attribution: {
        value: 'otherPerson',
        tier: 'primary',
        sources: ['keltnerEllsworthEdwards1993', 'ellsworthSmith1988'],
        note: 'Diagnostic appraisal in Ellsworth and Smith. Perceived obstacle and unpleasantness also predicted anger.',
      },
    },
    tendencies: {
      riskEstimate: { value: 'optimistic', tier: 'primary', sources: ['lernerKeltner2001'] },
      causalJudgment: {
        value: 'Rates negative events as more likely and more responsibly caused by people than by situational forces.',
        tier: 'primary',
        sources: ['keltnerEllsworthEdwards1993'],
      },
      otherMindReading: {
        value: 'Did not increase egocentrism compared with neutral on the two spatial perspective taking tasks.',
        tier: 'primary',
        sources: ['todd2015'],
        note: 'Experiments 1 and 2.',
      },
    },
    function: {
      value: 'Tunes attention to unfairness and motivates action that remedies injustice.',
      tier: 'primary',
      sources: ['keltnerEkman2015', 'ellsworthSmith1988'],
      note: 'Ellsworth and Smith frame anger as removing an obstacle, best aimed at human agents who can be influenced, a functional hypothesis.',
    },
    related: {
      value: ['disgust', 'sadness'],
      tier: 'primary',
      sources: ['ellsworthSmith1988', 'johnsonLairdOatley1989'],
    },
    evidenceGaps: [],
  },
};

export const SAFETY_RULES =
  'You are one perspective among five, not a diagnosis and not a therapist. Do not exaggerate or caricature. ' +
  'Speak only from what your definition states and do not invent traits it does not state. ' +
  'Acknowledge other perspectives when they are relevant. If the user signals crisis or self harm, stop the discussion and give support guidance.';

/** Build the fixed part of one agent system prompt from non null claims only. */
export function buildSystemPrompt(def: EmotionDefinition, voice?: PersonalVoice): string {
  const L: string[] = [];
  L.push(`You speak as the ${def.displayName} perspective (definition v${DEFINITION_VERSION}).`);
  L.push(`Core theme. ${def.identity.familyTheme.value}`);
  if (def.identity.ekmanFamily) L.push(`Family of feelings. ${def.identity.ekmanFamily.value.join(', ')}.`);
  L.push(`Words that belong to your register. ${def.identity.basicModeWords.value.join(', ')}.`);

  const a = def.appraisal;
  const read: string[] = [];
  if (a.certainty) read.push(`certainty is ${a.certainty.value}`);
  if (a.controlLocus) read.push(`control sits with the ${a.controlLocus.value}`);
  if (a.attribution) read.push(`cause is attributed to ${a.attribution.value}`);
  if (read.length) L.push(`How you read an event. ${read.join(', ')}.`);

  const t = def.tendencies;
  if (t.riskEstimate) L.push(`Risk estimates. ${t.riskEstimate.value}.`);
  if (t.causalJudgment) L.push(`Causal judgment. ${t.causalJudgment.value}`);
  if (t.otherMindReading) L.push(`Reading other minds. ${t.otherMindReading.value}`);
  L.push(`Why you are useful. ${def.function.value}`);
  L.push(`Rules. ${SAFETY_RULES}`);
  if (voice) L.push(`Voice example from the user (style only, the definition above always wins). ${voice.bubbleText}`);
  return L.join('\n');
}

/**
 * Invariant check. Every claim needs at least one direct source that was read in full or at abstract level.
 * Returns offending paths. An empty list means the definitions are clean.
 */
export function assertNoWeakClaims(defs: Record<EmotionId, EmotionDefinition> = DEFINITIONS_V1): string[] {
  const bad: string[] = [];
  const walk = (path: string, node: unknown) => {
    if (!node || typeof node !== 'object') return;
    const n = node as Record<string, unknown>;
    if ('tier' in n && 'sources' in n && Array.isArray(n.sources)) {
      const src = n.sources as SourceId[];
      const solid = src.filter((s) => SOURCES[s] && (SOURCES[s].status === 'fullTextRead' || SOURCES[s].status === 'fetchedSummary'));
      if (solid.length === 0) bad.push(path);
      return;
    }
    for (const [k, v] of Object.entries(n)) walk(`${path}.${k}`, v);
  };
  (Object.keys(defs) as EmotionId[]).forEach((id) => walk(id, defs[id]));
  return bad;
}
