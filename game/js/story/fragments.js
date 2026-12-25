// Everything the house has to say. Rules for writing here:
//  - Every fragment must fit at least two of these: a child who grew up here; a parent who lived here;
//    somebody who was never here and is making it all up. If it only fits one, rewrite it.
//  - Never confirm. Never explain. Two or three short sentences.
//  - Lonely and warm, slightly wrong. Not a threat.

/** id -> { title, text } as written in the journal, in the player's own hand. */
export const FRAGMENTS = {
  couch: { title: 'The couch', text: 'Two dents in the cushions. I fit the small one. I also fit the big one.' },
  tv: { title: 'The television', text: 'When it goes dark you can see the whole room in the glass. The couch is in it. The couch is empty.' },
  phone: { title: 'One message', text: 'A fan, running. Somebody breathes in, the way you do before you speak. Then the tape ends. It was recorded in this room.' },
  bookshelf: { title: 'The shelf', text: 'There is a gap the width of one photo album. No dust in the gap.' },
  clock: { title: 'Thirteen to four', text: 'The clock ticks but it does not get any later. I keep feeling that somebody is due home.' },
  window: { title: 'Across the way', text: 'The house over there has our curtains. It looks like a nice place. It looks like somebody lives there.' },
  faucet: { title: 'The tap', text: 'It was already running when I got here. I turned it off without looking for the handle.' },
  fridge: { title: 'On the fridge', text: '"Back late. Don\'t wait up." No name. I know the handwriting. It could be mine.' },
  table: { title: 'The kitchen table', text: 'Two chairs. On the floor there are marks from the legs of a third.' },
  front_door: { title: 'Going out', text: 'I went out at the front and came in at the back. It had stopped raining, or it never was. My shoes are dry.' },
  photo_0: { title: 'Seven candles', text: 'I can remember the cake. I can\'t remember which side of the table I was on.' },
  photo_1: { title: 'The first day', text: '"You took this one," it says on the back. So that is why I am not in it.' },
  photo_2: { title: 'Asleep', text: 'Somebody small on the big couch, or somebody tired. "Didn\'t want to wake you."' },
  photo_3: { title: 'The garden', text: 'Beans, sunflowers, a blue bucket. On the back: "We never had a garden."' },
  photo_4: { title: 'The beach', text: 'One person, very far out. "Can you find me?" I have been looking for a while now.' },
  height_marks: { title: 'The door frame', text: 'Pencil marks, one for every year. The marks go up. The dates go down.' },
  thermostat: { title: 'Sixty-eight', text: 'There is tape over the dial so nobody can turn it. The tape has been peeled off and put back many times.' },
  mirror: { title: 'The mirror', text: 'I wipe it, and someone is standing exactly where I am. I can\'t find the face.' },
  toothbrushes: { title: 'Three toothbrushes', text: 'Red, blue, and a short one. Two of them are dry. I didn\'t check which one I reached for.' },
  bed_made: { title: 'The made bed', text: 'Tight corners. Either nobody sleeps here, or somebody wanted it to look that way.' },
  bed_unmade: { title: 'The other bed', text: 'The pillow is still warm. I put my hand there before I thought about it.' },
  calendar: { title: 'The calendar', text: 'The days are crossed off, one by one, and then they aren\'t. Nobody turned the page.' },
  drawer: { title: 'A list', text: 'Tap. Fridge door. Hall light. Fan. Say goodnight. Everything is ticked but the last.' },
  drawing: { title: 'A drawing', text: 'A house in crayon. Four windows and a sun. The person standing next to it is too big to fit through the door.' },
  monitor: { title: 'The receiver', text: 'It is switched on. You can hear a room. There is a fan in it, and it is later there.' },
  empty: { title: 'Behind the closet', text: 'The living room, before. Or after. The carpet remembers where everything goes.' },
  empty_phone: { title: 'No messages', text: 'They left the phone plugged in. In case.' },
  old_kitchen: { title: 'The kitchen', text: 'One cup, a bowl of something orange, and the coffee machine is still on. I have never been here. I know which drawer the spoons are in.' },
  old_coats: { title: 'Coats', text: 'So this is where they went. One of them is my size. There is a bus ticket in the pocket, and it hasn\'t been used.' },
  forest: { title: 'The forest', text: 'It starts where the grass stops, and it does not stop. From in there you would see every lit window. You would know who was still up.' },
  old_fire: { title: 'The fire', text: 'Somebody let it burn down and went to bed. It is only embers. I put my hands out anyway.' },
  old_dining: { title: 'Two plates', text: 'The table is laid for two, across from each other. There is a scratch where a third plate used to slide.' },
  old_bed: { title: 'The big bed', text: 'Both lamps are on. One side has been slept in, or both, close together. You can climb up from the foot end without waking anyone.' },
  old_small: { title: 'By the window', text: 'A house, and then trees, all the way to the edge of the paper. One window has been left white. I think that was for me to fill in.' },
  old_cellar: { title: 'Under the kitchen', text: 'I went down and down and came up in the kitchen. The other one. The tap was cold, as if I had only just left.' },
  upstairs: { title: 'Upstairs', text: 'It is the same hallway, but later. The door handles are higher than I remember.' },
  blank_photos: { title: 'The same frames', text: 'All the pictures are here. The rooms, the cake, the sea. They only forgot to put us in.' },
  transmitter: { title: 'The other half', text: 'So this is the room I was hearing. It has a light on it. It is listening. I said "it\'s all right" to it, and then felt silly.' },
  hum: { title: 'The hum', text: 'Everything is off now. Something is still humming. It moves when I move.' },
};

/** What is written on the back of each photograph. */
export const PHOTO_BACKS = {
  photo_0: 'Seven candles.\nIt rained all day.',
  photo_1: 'First day in the house!\n(You took this one.)',
  photo_2: "Out like a light.\nDidn't want to wake you.",
  photo_3: 'We never had\na garden.',
  photo_4: 'Can you\nfind me?',
};

/** How much of the house you need to have noticed before you are tired enough to lie down. */
export const FRAGMENTS_BEFORE_SLEEP = 12;

export const LINES = {
  wakeHome: ['The fire is nearly out.'],
  wake: ['The TV is on.'],
  wakeAgain: ['The TV is on.', 'I must have dozed off.'],
  wakeDark: ['The TV is off. I must have done that.'],
  evening: 'It is later than it was.',
  notTired: ["I'm not tired yet.", 'Not yet. There was something I was going to do.'],
  faucetOff: 'It stops. For a moment, so does everything else.',
  closet: 'There used to be coats.',
  emptyClosetNight: 'It is daytime in there.',
  drawerNote: 'There is a note under the socks.',
  fridgeOpen: 'Half a lemon. A light that is always on.',
  sleep: ['Somebody says goodnight.', 'I think it was me.'],
};
