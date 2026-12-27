// What each tradition says. The palm map shows it and the reading is built from it.
// d = drawn path on the right-hand diagram (viewBox 0 0 400 540).
const LINES = [
  { id: 'heart', name: 'Heart line', color: '#c2123f', d: 'M100 306C150 316 232 306 262 246', at: [96, 306],
    western: ['Heart line', 'How you love and show feeling. Ending under the index finger reads as idealistic in love, under the middle finger as more self-protective. A deep curve is demonstrative, a straight one reserved.'],
    indian: ['Hridaya Rekha', 'Devotion as well as romance. A clear line rising toward the mount of Guru (Jupiter) is read as sincere, generous affection.'],
    chinese: ['Tiān wén 天紋, heaven line', 'The top line of the three powers. It stands for heaven: feeling, relationships and what you receive from above and before you.'] },
  { id: 'head', name: 'Head line', color: '#0b6fa4', d: 'M304 324C250 322 182 346 122 398', at: [118, 402],
    western: ['Head line', 'How you think. Straight across is practical, sloping toward the wrist is imaginative. Joined to the life line at the start reads as careful, separate as independent.'],
    indian: ['Mastishka Rekha', 'Buddhi, or discernment. A long, even line is read as steady judgement and retained learning.'],
    chinese: ['Rén wén 人紋, human line', 'The middle line stands for the person between heaven and earth: will, intellect and what you make of your own chances.'] },
  { id: 'life', name: 'Life line', color: '#2b7a3d', d: 'M306 316C236 326 200 412 224 500', at: [230, 480],
    western: ['Life line', 'Energy, roots and changes of direction. A wide sweep is outgoing, a tight one conserves energy. Its length does not show how long you live.'],
    indian: ['Jeevan Rekha', 'Prana, or vitality, circling the mount of Shukra (Venus). Upward branches are read as effort that lifts your position.'],
    chinese: ['Dì wén 地紋, earth line', 'The lowest line stands for earth: home, family footing and physical stamina.'] },
  { id: 'fate', name: 'Fate line', color: '#8a4b00', d: 'M206 500C210 430 214 350 220 266', at: [207, 440],
    western: ['Fate or Saturn line', 'Direction in work and duty. Many hands have only part of one, or none, which reads as a self-directed path.'],
    indian: ['Bhagya Rekha', 'The line of fortune, running to the mount of Shani (Saturn). Where it starts shows where support comes from: the wrist for self, the Moon side for other people.'],
    chinese: ['Yù zhù wén 玉柱紋, jade pillar', 'A pillar rising through the Bright Hall in the centre of the palm. Upright and clear is read as career standing.'] },
  { id: 'sun', name: 'Sun line', color: '#b8860b', d: 'M168 404C172 360 170 310 168 268', at: [169, 372],
    western: ['Apollo or Sun line', 'Recognition, taste and satisfaction in what you make. Often short and starting late.'],
    indian: ['Surya Rekha', 'Name and honour. Alongside a good Bhagya Rekha it is read as effort that gets noticed.'],
    chinese: ['Tàiyáng xiàn 太陽線', 'Reputation, reaching up toward Lí, the fire palace of renown.'] },
  { id: 'mercury', name: 'Mercury line', color: '#6a3d9a', d: 'M190 478C160 430 130 360 119 288', at: [141, 380],
    western: ['Mercury or health line', 'Communication and business sense. Older books tied it to health, and many hold that its absence is the better sign.'],
    indian: ['Budha Rekha', 'Trade, speech and quick wit, running to the mount of Budha (Mercury).'],
    chinese: ['Jiànkāng xiàn 健康線', 'Balance and daily habits. Its absence is commonly welcomed.'] },
  { id: 'marriage', name: 'Relationship lines', color: '#c2123f', d: 'M91 286L122 284M92 274L114 272', at: [88, 279],
    western: ['Lines of attachment', 'Significant bonds, not a count of marriages. Clear and level is steady.'],
    indian: ['Vivah Rekha', 'Partnership. The clearest line is given the most weight.'],
    chinese: ['Hūnyīn xiàn 婚姻線', 'Read from the clearest line. Level or slightly rising is favourable.'] },
  { id: 'girdle', name: 'Girdle of Venus', color: '#a3195b', d: 'M146 254C172 288 226 288 248 248', at: [196, 280],
    western: ['Girdle of Venus', 'Heightened sensitivity and a strong response to beauty.'],
    indian: ['Shukra Valaya', 'Warmth, charm and strong attraction, which older texts advise keeping in balance.'],
    chinese: ['Peach blossom lines', 'Charm and romantic magnetism, often described with the image of peach blossom.'] },
  { id: 'bracelets', name: 'Wrist lines', color: '#444444', d: 'M148 512Q204 526 260 511M152 525Q206 538 256 524', at: [204, 528],
    western: ['Rascettes or bracelets', 'Stamina and a settled foundation.'],
    indian: ['Manibandha', 'Important in Samudrika Shastra. Three clear, unbroken bracelets are called highly auspicious.'],
    chinese: ['Wrist creases', 'Little used as fortune lines. They border Kǎn, the water palace at the base of the palm.'] },
];

// Raised areas: the same ground, three naming systems.
const MOUNTS = [
  { id: 'jupiter', name: 'Under the index finger', x: 280, y: 268, western: 'Jupiter: ambition, leadership', indian: 'Guru: wisdom, teaching', chinese: 'Xùn 巽, wind: wealth, plans' },
  { id: 'saturn', name: 'Under the middle finger', x: 222, y: 252, western: 'Saturn: duty, patience', indian: 'Shani: discipline, labour', chinese: 'Lí 離, fire: renown' },
  { id: 'apollo', name: 'Under the ring finger', x: 169, y: 256, western: 'Apollo: art, warmth', indian: 'Surya: honour', chinese: 'Lí 離, fire: renown' },
  { id: 'mercury', name: 'Under the little finger', x: 118, y: 262, western: 'Mercury: wit, trade', indian: 'Budha: speech, skill', chinese: 'Kūn 坤, earth: nurture, family' },
  { id: 'mars_inner', name: 'Inside the thumb, upper', x: 292, y: 350, western: 'Inner Mars: courage', indian: 'Mangal: boldness', chinese: 'Zhèn 震, thunder: drive' },
  { id: 'mars_outer', name: 'Outer edge, middle', x: 108, y: 352, western: 'Outer Mars: resilience', indian: 'Mangal: endurance', chinese: 'Duì 兌, lake: joy, partners' },
  { id: 'venus', name: 'Base of the thumb', x: 274, y: 428, western: 'Venus: love, vitality', indian: 'Shukra: pleasure, comfort', chinese: 'Gèn 艮, mountain: siblings, home' },
  { id: 'moon', name: 'Outer edge, lower', x: 128, y: 452, western: 'Moon: imagination, travel', indian: 'Chandra: mind, feeling', chinese: 'Qián 乾, heaven: father, mentors' },
  { id: 'plain', name: 'Hollow of the palm', x: 196, y: 380, western: 'Plain of Mars: temperament', indian: 'Rahu and Ketu: karmic turns', chinese: 'Míng táng 明堂, bright hall: present state' },
];

const MARKS = [
  ['Cross', 'An obstacle or turning point; favourable on Jupiter', 'Mixed; favourable on Guru', 'A point of friction to handle with care'],
  ['Star', 'A sudden, striking event; brilliant on Apollo', 'Sudden rise when on a mount', 'Auspicious in the right palace'],
  ['Triangle', 'Skill and mental balance', 'Trikona: gain, property', 'Talent, stored resources'],
  ['Square', 'Protection around a weak spot', 'Protection, stability', 'The seal shape: authority, protection'],
  ['Island', 'A stretch of divided energy', 'Yava on the thumb is lucky; an island on a line is strain', 'A spell of blockage'],
  ['Grille', 'Scattered energy', 'Restlessness in that planet', 'Tangled affairs in that palace'],
  ['Trident', 'Success from several sides', 'Trishula: great fame, protection', 'Three-pronged rise, favourable'],
  ['Fish', 'Rare in Western books', 'Matsya: fortune, spiritual merit', 'Abundance, as in the wider fish symbol'],
  ['Joined heart and head line', 'Intense focus: feeling and thought as one', 'Single-minded force', 'Duàn zhǎng 斷掌: strong will, decisiveness'],
];

// The structural split: chirognomy (form) beside chiromancy (lines).
const FORM = [
  ['Palm and finger proportion', 'Earth: square palm, short fingers. Air: square palm, long fingers. Water: long palm, long fingers. Fire: long palm, short fingers.'],
  ['Fingertips', "D'Arpentigny's types: square is orderly, spatulate is active, conic is artistic, pointed is idealistic, knotty is philosophical."],
  ['Thumb', 'Upper joint for will, second joint for reasoning. A wide angle from the hand reads as open-handed and independent.'],
  ['Finger lengths and spacing', 'A longer index finger reads as leadership, a longer ring finger as risk and flair. Wide gaps read as independence.'],
  ['Mounts', 'Which pads are full and which are flat shows where energy gathers.'],
];

// The introduction: where hand reading comes from.
const ORIGINS = [
  ['Antiquity', 'Reading signs in the hand appears across Asia, the Near East and the Mediterranean. No single birthplace is proven. Greek writers knew of it, and later treatises borrowed Aristotle\'s name without good evidence.'],
  ['India', 'Palm reading, Hasta Samudrika, is one branch of Samudrika Shastra, the Sanskrit study of bodily features. A major early work, the Samudrika-tilaka, was completed around 1175. Many other texts are undated.'],
  ['China', 'Hand reading, shǒu xiàng 手相, grew as part of xiàng shù 相術, the wider art of reading face and body. Tradition places its roots in the Zhou dynasty, though firm early dates are hard to pin down.'],
  ['Mid-1100s', 'The oldest surviving palm reading text in Western Europe is copied into the Eadwine Psalter in England. Early European chiromancy drew on Arabic learning.'],
  ['About 1470', 'Johannes Hartlieb\'s Die Kunst Ciromantia is printed at Augsburg, among the earliest printed books on the subject. In the next century the Church moves to suppress palm reading.'],
  ['1839', 'Casimir d\'Arpentigny publishes La Chirognomie, which sorts hands into types by their shape and starts the modern revival.'],
  ['1880s', 'Edward Heron-Allen\'s Manual of Cheirosophy joins the "twin sciences" of chirognomy and chiromancy under one word. A Chirological Society follows in London in 1889.'],
];
const BRANCHES = [
  ['Chirognomy', 'The form of the hand', 'Shape of the palm, fingers, thumb and mounts. Read as temperament: what you are made of.'],
  ['Chiromancy', 'The lines of the hand', 'Creases and marks such as crosses, stars and islands. Read as how that temperament is lived.'],
];
const SCHOOLS = [
  ['Western', 'Modern palmistry', 'Names lines and mounts after classical planets and leans toward character more than prophecy.'],
  ['Indian', 'Hastarekha, Samudrika Shastra', 'Sits beside Jyotish astrology. Gives great weight to auspicious signs such as the fish, conch and lotus.'],
  ['Chinese', 'Shǒu xiàng 手相', 'Reads the three main lines as heaven, human and earth, and lays the eight trigrams over the palm as palaces.'],
];
