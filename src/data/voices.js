export const VOICE_PROFILES = {
  soaringKite: {
    id: 'soaringKite',
    name: 'Soaring Kite',
    description: 'Your voice sweeps boldly from low to high.',
  },
  swiftCurrent: {
    id: 'swiftCurrent',
    name: 'Swift Current',
    description: 'Quick, nimble, and full of rhythmic energy.',
  },
  echoingPeak: {
    id: 'echoingPeak',
    name: 'Echoing Peak',
    description: 'Rich, commanding, and built to carry far.',
  },
  deepLake: {
    id: 'deepLake',
    name: 'Deep Lake',
    description: 'Low, steady, and grounded with quiet warmth.',
  },
  brightRay: {
    id: 'brightRay',
    name: 'Bright Ray',
    description: 'High, crisp, and effortlessly light.',
  },
  whisperingBreeze: {
    id: 'whisperingBreeze',
    name: 'Whispering Breeze',
    description: 'Soft and delicate, meant to be heard up close.',
  },
  calmRiver: {
    id: 'calmRiver',
    name: 'Calm River',
    description: 'Balanced, natural, and smoothly flowing.',
  },
};

/**
 * Classifies voice metrics into one of the seven voice archetypes.
 * Evaluates rules in strict priority order.
 */
export function classifyVoice({ avgPitch, rangeSemitones, loudness, tempo, lowVoice }) {
  if (lowVoice) {
    return VOICE_PROFILES.whisperingBreeze;
  }
  if (rangeSemitones >= 14 && loudness >= 40) {
    return VOICE_PROFILES.soaringKite;
  }
  if (tempo >= 4.5) {
    return VOICE_PROFILES.swiftCurrent;
  }
  if (loudness >= 60) {
    return VOICE_PROFILES.echoingPeak;
  }
  if (avgPitch < 135) {
    return VOICE_PROFILES.deepLake;
  }
  if (avgPitch > 215) {
    return VOICE_PROFILES.brightRay;
  }
  if (loudness < 18) {
    return VOICE_PROFILES.whisperingBreeze;
  }
  return VOICE_PROFILES.calmRiver;
}
