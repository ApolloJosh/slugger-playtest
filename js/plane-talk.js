self.PlaneTalk = (() => {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const TELL = { neck: 'rubs his neck', lean: 'leans in', back: 'sits way back', chips: 'peeks at his chips', cards: 'checks his cards again', still: 'goes very still' };
  const S = (loose, agg, bluff, stick, good, bad, how) => ({ loose, agg, bluff, stick, good, bad, how });
  const PLAYERS = {
    'Diesel': S(.7, .95, .4, .2, 'still', 'lean', 'He bullies everybody. Half the time he\'s got nothing.'), 'Peaches': S(.1, .6, .06, 0, 'chips', 'neck', 'He only bets when it\'s real. Just get out of the way.'), 'Moose': S(.9, .2, .05, 1, 'lean', 'chips', 'You can\'t bluff him. He doesn\'t know he\'s supposed to fold.'),
    'Meatball': S(1, .9, .45, .6, 'cards', 'back', 'Plays every hand. Every one. Once with three cards.'), 'Two-Bags': S(.35, .7, .2, .1, 'back', 'cards', 'He\'s decent. Watch him, not his cards.'), 'Gravy': S(.6, .4, .15, .5, 'neck', 'still', 'He\'s nervous when he\'s winning. It\'s a sad way to live.'),
    'Professor': S(.15, .8, .25, 0, 'still', 'chips', 'Does the math out loud. Then loses.'), 'Hot Rod': S(.8, 1, .5, .3, 'back', 'neck', 'He bets like he drives.'), 'Pickles': S(.5, .3, .1, .7, 'cards', 'lean', 'He\'s mostly here for the snacks.'),
    'Deacon': S(.2, .5, .03, .1, 'neck', 'back', 'He says he never lies. So far, true.'), 'Sunshine': S(.65, .6, .3, .4, 'lean', 'still', 'Smiles the whole time. It\'s horrible.'), 'Lug Nut': S(.85, .5, .2, .9, 'chips', 'cards', 'He\'ll call with anything. He called with a napkin once.'),
  };
  const player = n => PLAYERS[n] || S(.5, .6, .2, .3, 'lean', 'neck', 'Never played with him. Bring extra money.');
  const BARK = {
    win: ['Come to daddy.', 'That\'s a boat payment.', 'I\'d like to thank my cards.', 'Ship it. Is that what people say?'], lose: ['I had it. I had it!', 'This deck is garbage.', 'My wife can\'t hear about this.', 'I meant to do that.'], fold: ['Nope.', 'Not with these.', 'I\'m out. I need a snack.', 'Take it.'],
    raise: ['Let\'s make it interesting.', 'More.', 'You scared, rookie?', 'I feel tall today.'], allin: ['All of it. All of it!', 'I didn\'t need that money anyway.', 'Tell my agent I love him.'], bust: ['I\'m done. That was my car.', 'I\'m going to go sit in the bathroom.', 'You people are criminals.'], bluff: ['You had THAT?', 'You bet all that with nothing? I respect it. I hate it.'], shake: ['Whoa! Nobody saw that card. Did you see that card?', 'Bumpy. Hey, don\'t look at those!'],
  };
  const COACH = {
    hello: ['Sit, stand, I don\'t care. Just don\'t touch the lineup card.', 'I don\'t sleep on planes. Somebody has to keep it up.', 'What. I\'m doing the crossword.', 'If this is about the food, I also ate it.'],
    advice: ['You want advice? Swing at the good ones. That\'s forty years in one sentence.', 'When your arm\'s tired, aim lower. When you\'re tired, sit down.', 'Pitch right after you hit one a mile? He\'s coming inside. Be ready.', 'Don\'t lift the day you\'re hurt. I had a guy do that. He\'s a mailman now.', 'Their guards look at the TV every few seconds. I\'m just saying what I\'ve noticed. For no reason.', 'If you\'re going to lose money on this plane, lose it to somebody who plays every day. Keep him happy.'],
    door: ['Kid. No.', 'That\'s a door. We\'re in the sky. Think.', 'Third time this year. Not even your record.'],
  };
  const PA = [
    { t: 'Pretend to be the pilot', say: ['This is your captain. I\'ve never done this before. Wish me luck.', 'This is your captain. If you look out the left side, that\'s bad.'], up: 2, down: 1, how: 'Half the plane is laughing. One man is praying.' },
    { t: 'Roast the bullpen', say: ['Will the bullpen please return their seats, and the last four games.', 'We\'re out of ice. The bullpen\'s arms took all of it.'], up: 2, down: 2, how: 'The back rows threw a shoe at the speaker.' },
    { t: 'Say something nice', say: ['I love you guys. Even the ones I don\'t know the names of.', 'Best team I\'ve ever been on. It\'s also the only one.'], up: 1, down: 0, how: 'It got weirdly quiet. Somebody sniffled.' },
  ];
  const PRANK = { ok: ['He has a mustache now. It\'s your best work.', 'You drew glasses on him. He looks smart.', 'His shoes are tied together. Beautiful.'], bad: ['He woke up. He\'s not laughing.', 'His eyes were open the whole time.'] };
  const BAR = { round: ['A round for everybody. You\'re a hero for ten minutes.', 'They drank it before you finished paying.'], one: ['Ginger ale. It has an umbrella in it.', 'It\'s warm. It\'s free. It\'s a plane.'] };
  const HI = ['Window seat. I like to know when to worry.', 'You ever wonder who\'s driving?', 'I\'m not scared of flying. I\'m scared of that guy\'s snoring.', 'Don\'t eat the fish. There is no fish. So don\'t eat it.', 'I packed one sock. For a week.', 'Are you going to play cards or just stand there?'];
  const LIKE = ['can\'t stand you', 'doesn\'t trust you', 'is a little annoyed with you', 'doesn\'t mind you', 'likes you', 'is on your side', 'would take a pitch for you'];
  return { pick, TELL, player, BARK, COACH, PA, PRANK, BAR, HI, LIKE };
})();
