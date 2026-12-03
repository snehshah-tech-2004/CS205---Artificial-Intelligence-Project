export const TAGS = [
    { id: 'work', emoji: '💼' },
    { id: 'study', emoji: '📚' },
    { id: 'family', emoji: '🏠' },
    { id: 'friends', emoji: '👥' },
    { id: 'love', emoji: '❤️' },
    { id: 'exercise', emoji: '🏃' },
    { id: 'outdoors', emoji: '🌳' },
    { id: 'relax', emoji: '🧘' },
    { id: 'hobbies', emoji: '🎨' },
    { id: 'music', emoji: '🎧' },
    { id: 'food', emoji: '🍕' },
    { id: 'travel', emoji: '✈️' },
  ]
  
  export const TAG_EMOJI = Object.fromEntries(TAGS.map((tag) => [tag.id, tag.emoji]))