export type BotEntry = {
  keywords: string[];
  answer: string;
};

export const agricultureQA: BotEntry[] = [
  {
    keywords: ['organic', 'fertilizer', 'compost', 'soil', 'natural'],
    answer: 'Organic fertilizers like compost, manure, and vermicast improve soil health naturally. Apply 2 weeks before planting. The MAO office offers free compost-making training.',
  },
  {
    keywords: ['rice', 'palay', 'planting', 'when to plant', 'season', 'calendar'],
    answer: 'Wet season: prepare seedlings in June, transplant in July. Dry season: start in December. Use certified seeds from the DA. Always monitor weather updates.',
  },
  {
    keywords: ['chicken', 'livestock', 'poultry', 'native chicken', 'backyard'],
    answer: 'Start with 10-20 native chickens. Build a secure coop, provide clean water, and use commercial feeds + kitchen scraps. Vaccinate against Newcastle disease at 2 weeks old.',
  },
  {
    keywords: ['fish', 'tilapia', 'pond', 'fishery', 'aquaculture'],
    answer: 'Maintain pH 6.5-8.5. Stock 2-3 tilapia fingerlings per sqm. Feed twice daily. The BFAR office provides free fingerlings for registered farmers.',
  },
  {
    keywords: ['subsidy', 'program', 'government', 'assistance', 'free', 'seedling', 'training'],
    answer: 'The DA and MAO offer free seedlings, fertilizers, and training. Visit the MAO office at the municipal hall. Bring a valid ID and proof of land ownership or tenancy.',
  },
  {
    keywords: ['pest', 'insect', 'disease', 'crop damage', 'spray', 'pesticide'],
    answer: 'For pest control, try neem oil or beneficial insects first. If severe, use approved pesticides — follow label instructions strictly. Report major outbreaks to the MAO.',
  },
  {
    keywords: ['corn', 'mais', 'vegetable', 'crop', 'planting'],
    answer: 'Prepare soil with compost. Plant at the start of the rainy season. Water regularly and watch for pests. The DA offers vegetable seeds for free — register at the MAO.',
  },
  {
    keywords: ['irrigation', 'water', 'drought', 'dry'],
    answer: 'For small farms, use drum irrigation or drip systems. The National Irrigation Administration (NIA) manages communal irrigation systems. Report water issues to the barangay office.',
  },
  {
    keywords: ['hello', 'hi', 'hey', 'good morning', 'good afternoon'],
    answer: 'Hello! I am the La Fortuna Agriculture Assistant. Ask me about farming tips, planting guides, livestock care, or government programs!',
  },
];

export function findBestAnswer(query: string): string {
  const q = query.toLowerCase().trim();
  for (const entry of agricultureQA) {
    for (const kw of entry.keywords) {
      if (q.includes(kw)) return entry.answer;
    }
  }
  return "I'm not sure about that. Try asking about farming tips, planting guides, livestock, or government programs. You can also visit the MAO office for more information.";
}
