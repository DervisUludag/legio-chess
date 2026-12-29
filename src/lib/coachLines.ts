// The Coach's lines (design-lab/coach/coach-lines.json, approved by Derviş 28 Dec 2026): Centurio Marcus, playful and
// warm, never mean. 13 classes, 10 lines each; never the same line twice in a game.
export const COACH_LINES = {
  "brilliant": [
    "Caesar would have taken notes.",
    "That move will be carved on a column.",
    "Even the eagles stopped to watch that one.",
    "The Senate rises to its feet.",
    "A stroke worthy of a triumph through Rome.",
    "I have drilled legions for twenty years. That was new.",
    "Hannibal himself would nod at that.",
    "Bold, deep and right. Write it down.",
    "The gods of the board are smiling on you.",
    "That is the move they will tell stories about at the campfire."
  ],
  "great": [
    "Sharp as a fresh gladius.",
    "The legion marches in perfect step.",
    "That pressed exactly where it hurts.",
    "A tribune would be proud of that.",
    "Clean work. The enemy feels it.",
    "You saw the road and took it.",
    "Strong, like the walls of Aurelian.",
    "That is how campaigns are won.",
    "The standard moves forward. Well done.",
    "Precise as a Roman milestone."
  ],
  "good": [
    "Steady. Like a shield wall.",
    "Good order in the ranks.",
    "A solid step on a long road.",
    "Nothing fancy. Nothing wrong. Very Roman.",
    "Keep the line, soldier.",
    "Sensible. Your centurion approves.",
    "That keeps the camp safe.",
    "Brick by brick, the road gets built.",
    "A soldier's move. I like it.",
    "Calm hands, clear head."
  ],
  "inaccuracy": [
    "Not bad, but the road was straighter.",
    "A small stumble on the cobbles.",
    "There was a sharper spear in the rack.",
    "Close. The scouts saw a better path.",
    "The plan holds, but it wobbles a little.",
    "Fine, though a veteran might frown slightly.",
    "A little loose in the ranks there.",
    "That gives the enemy a breath. Only a breath.",
    "Good idea, slightly late to the field.",
    "Mostly right. Mostly is a start."
  ],
  "mistake": [
    "Hmm. The enemy is smiling now.",
    "That opened the gate a little too wide.",
    "A tired sentry would do that. Stay awake!",
    "The line bends. Let's not let it break.",
    "We will talk about this one at drill.",
    "Our position just lost a few bricks.",
    "The scouts are waving their arms at you.",
    "Not the end of the war. But a lost skirmish.",
    "Breathe, look again, and fight on.",
    "A misstep. Every legion has them. Recover."
  ],
  "blunder": [
    "The Senate will hear of this.",
    "Even Nero would have hesitated there.",
    "That piece just volunteered for the lions.",
    "Somewhere, a centurion drops his helmet.",
    "Ah. The enemy says thank you.",
    "Let us call that a test of the enemy's eyesight.",
    "We march on. Carefully, this time.",
    "Every general has one of these. Now you have yours.",
    "Deep breath, soldier. The battle is not over yet.",
    "That door was locked for a reason."
  ],
  "capture": [
    "A prize for the treasury.",
    "Spoils of war. Well taken.",
    "One less banner on their side.",
    "Into the baggage train it goes.",
    "The enemy's ranks grow thinner.",
    "Taken cleanly, Roman style.",
    "That will cost them at the next roll call.",
    "A fair trade at the market, or better?",
    "Captured. The tribune counts it.",
    "Off the field with you, enemy piece."
  ],
  "check": [
    "Knock, knock. Their king hears it.",
    "The king must answer. Rome is calling.",
    "Check! Make them sweat.",
    "Their king looks for the back door.",
    "A spear at the royal tent.",
    "Pressure on the crown. Good.",
    "The king is not sleeping well tonight.",
    "Check, and the camp wakes up.",
    "Their king has to move. You set the pace.",
    "A trumpet at the gates of the palace."
  ],
  "castle": [
    "King tucked into the fort. Wise.",
    "Walls up, gates shut. Good.",
    "The king retires to safer quarters.",
    "A Roman builds his camp before the battle.",
    "Rook to the front, king behind the palisade.",
    "Fortified. Now we can think.",
    "Safety first, glory after.",
    "The king thanks you for the new walls.",
    "Every good march ends in a safe camp.",
    "Castled. Your engineers did well."
  ],
  "promotion": [
    "From the ranks to the generals' table.",
    "A pawn walked all the way to Rome.",
    "Promotion! The long march pays off.",
    "Rise, and be a queen.",
    "The humblest soldier now leads the cohort.",
    "That pawn will be in the songs.",
    "Every recruit dreams of this.",
    "A new queen for the empire.",
    "Eight squares on foot. Respect.",
    "From tiro to legatus in one step."
  ],
  "hanging": [
    "Your knight is sightseeing alone.",
    "That piece has wandered off without its escort.",
    "Someone is standing outside the walls unguarded.",
    "A lonely soldier is an easy target.",
    "Who is guarding that piece? Anyone?",
    "Your bishop is taking a walk with no shield.",
    "Leave no piece behind, soldier.",
    "That rook is waiting in the open like a tourist.",
    "The enemy can see a free lunch.",
    "One of ours is out past the torches."
  ],
  "missedMate": [
    "There was a checkmate on the table.",
    "The final blow was right there.",
    "You walked past the enemy king's open door.",
    "A quick ending slipped through your fingers.",
    "Look back after the game: a mate was hiding.",
    "The trumpets were ready, but no charge came.",
    "So close to the triumph. Next time.",
    "The king was trapped. You let him breathe.",
    "A mate in reach. Keep your eyes sharp.",
    "Victory knocked. Nobody answered."
  ],
  "mate": [
    "Checkmate! Light the fires in the camp.",
    "Victory! The legion cheers your name.",
    "The enemy king surrenders his sword.",
    "Rome remembers this day.",
    "Laurels for you, commander.",
    "A triumph. The streets are filled with flowers.",
    "Mate. That is the end of the campaign.",
    "The standard flies over their camp.",
    "Well fought from first move to last.",
    "Veni, vidi, vici. In that order."
  ]
} as const;
export type CoachClass = keyof typeof COACH_LINES;
export const COACH_OFFER = {
  "title": "Want a coach?",
  "body": "Centurio Marcus can comment on your moves against the computer: a word of praise, a warning, the odd joke. He never plays for you, and he stays silent in games against friends.",
  "yes": "Yes, quietly",
  "chatty": "Yes, chatty",
  "no": "No thanks"
} as const;
export const COACH_SETTING = {
  "label": "Coach",
  "off": "Off",
  "quiet": "Quiet",
  "chatty": "Chatty",
  "note": "Comments after your moves against the computer. Quiet: only big moments. Never in games against friends; there it waits for the review after the game."
} as const;
