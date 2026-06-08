import type { Word } from '../types/word.ts'

function w(
  word: string,
  partOfSpeech: string,
  definition: string,
  example: string,
  difficulty: number,
): Word {
  return {
    id: word.toLowerCase(),
    word,
    partOfSpeech,
    definition,
    example,
    difficulty,
  }
}

export const SEED_WORDS: Word[] = [
  w('Brave', 'adjective', 'Ready to face danger or pain; showing courage', 'The brave firefighter ran into the building.', 1),
  w('Happy', 'adjective', 'Feeling or showing pleasure or contentment', 'She felt happy on her birthday.', 1),
  w('Quiet', 'adjective', 'Making little or no noise', 'The library was quiet in the afternoon.', 1),
  w('Gather', 'verb', 'Come together; assemble or accumulate', 'Friends gather every Friday for dinner.', 2),
  w('Ancient', 'adjective', 'Belonging to the very distant past', 'They explored ancient ruins in Greece.', 2),
  w('Polite', 'adjective', 'Having or showing good manners', 'He was polite and held the door open.', 2),
  w('Eloquent', 'adjective', 'Fluent or persuasive in speaking or writing', 'She gave an eloquent speech at the ceremony.', 3),
  w('Resilient', 'adjective', 'Able to recover quickly from difficulties', 'Children are remarkably resilient after setbacks.', 3),
  w('Pragmatic', 'adjective', 'Dealing with things sensibly and realistically', 'We need a pragmatic approach to solve this.', 3),
  w('Ephemeral', 'adjective', 'Lasting for a very short time', 'The ephemeral beauty of cherry blossoms draws crowds.', 4),
  w('Ubiquitous', 'adjective', 'Present or found everywhere', 'Smartphones have become ubiquitous in modern life.', 4),
  w('Serendipity', 'noun', 'Events discovered by chance in a happy way', 'Finding that book was pure serendipity.', 4),
  w('Obfuscate', 'verb', 'Make unclear, obscure, or unintelligible', 'The report seemed designed to obfuscate the truth.', 5),
  w('Perspicacious', 'adjective', 'Having keen mental discernment and good judgment', 'Her perspicacious analysis impressed the board.', 5),
  w('Recalcitrant', 'adjective', 'Having an obstinately uncooperative attitude', 'The recalcitrant student refused to follow instructions.', 5),
  w('Kind', 'adjective', 'Having a friendly and generous nature', 'A kind stranger helped her carry groceries.', 1),
  w('Swift', 'adjective', 'Happening quickly or promptly', 'The swift runner won the race.', 1),
  w('Honest', 'adjective', 'Free of deceit; truthful and sincere', 'An honest answer is always appreciated.', 2),
  w('Vivid', 'adjective', 'Producing powerful feelings or strong images', 'She had a vivid memory of the beach.', 2),
  w('Diligent', 'adjective', 'Showing care and effort in work or duties', 'She was a diligent student.', 3),
  w('Ambivalent', 'adjective', 'Having mixed feelings or contradictory ideas', 'He felt ambivalent about the job offer.', 3),
  w('Meticulous', 'adjective', 'Showing great attention to detail', 'She kept meticulous records of every expense.', 4),
  w('Fortuitous', 'adjective', 'Happening by chance rather than design', 'A fortuitous meeting led to their friendship.', 4),
  w('Hegemony', 'noun', 'Leadership or dominance by one group over others', 'The empire maintained hegemony for decades.', 5),
  w('Quixotic', 'adjective', 'Exceedingly idealistic; unrealistic and impractical', 'His quixotic quest was admirable yet doomed.', 5),
]

/** Placement quiz: 2 words per difficulty band (1–5). */
export const PLACEMENT_WORDS: Word[] = [
  w('Calm', 'adjective', 'Not showing nervousness or strong emotion', 'He remained calm during the storm.', 1),
  w('Bright', 'adjective', 'Giving out much light; intelligent', 'The bright sun warmed the garden.', 1),
  w('Curious', 'adjective', 'Eager to know or learn something', 'The curious child asked many questions.', 2),
  w('Fragile', 'adjective', 'Easily broken or damaged', 'Handle the fragile vase with care.', 2),
  w('Coherent', 'adjective', 'Logical and consistent; easy to understand', 'She gave a coherent explanation of the plan.', 3),
  w('Tenacious', 'adjective', 'Tending to keep a firm hold; persistent', 'Her tenacious spirit kept the team going.', 3),
  w('Esoteric', 'adjective', 'Intended for or likely to be understood by few', 'The lecture covered esoteric philosophical ideas.', 4),
  w('Capricious', 'adjective', 'Given to sudden changes of mood or behavior', 'The capricious weather ruined our picnic.', 4),
  w('Obsequious', 'adjective', 'Obedient or attentive to an excessive degree', 'The obsequious assistant agreed with everything.', 5),
  w('Sagacious', 'adjective', 'Having keen discernment and good judgment', 'The sagacious elder offered wise counsel.', 5),
]
