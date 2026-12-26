self.Road = (() => {
  const S = Season, x = () => S.s.x.road, pick = a => a[Math.floor(Math.random() * a.length)];
  const FIRST = [['', 'Your first road trip.'], ['Skip', 'Listen up. This isn\'t our building. No weight room. No equipment room. You don\'t touch the good soap.'], ['You', 'What do I touch?'], ['Skip', 'Baseballs. And their guard watches the hall now, so if you go visiting, don\'t get caught.']];
  const FOUND = [['Airport security', 'Sir, is this your bag? It\'s ticking. No, sorry, that\'s a razor. But this isn\'t.'], ['You', 'Those are vitamins.'], ['Airport security', 'In a syringe?']];
  const HI = ['The clubhouse guy left you a towel. One towel. For the team.', 'Someone wrote LOSER on your locker. They spelled it right this time.', 'The shower has two settings, cold and brown.', 'A child in the parking lot told you to retire.', 'Your hotel is next to an airport, a train and a rooster.', 'The spread is one tray of ham. Nobody knows how old it is.', 'The vending machine only takes their money.'];
  S.part('road', {
    fresh: () => ({ first: 1, found: null, park: '' }),
    on(k, d) { const o = x(); if (k === 'flight') { S.search(); if (d.home) o.park = ''; } else if (k === 'search') o.found = d; return null; },
    cue(where) { const o = x(); if (where === 'plane') return null; if (o.found) { const f = o.found; o.found = null; return { lines: [...FOUND, ['', `They kept ${f.n === 1 ? 'the dose' : `all ${f.n} doses`} and $${f.fine.toLocaleString('en-US')}. Nobody calls the league. You signed four autographs.`]] }; } if (where !== 'road') return null; if (o.first) { o.first = 0; o.park = S.s.at; return { lines: FIRST }; } if (o.park !== S.s.at) { o.park = S.s.at; const g = S.game(S.s.day); return Math.random() < .55 ? { lines: [['', `${g.foe.city}. ${pick(HI)}`]] } : null; } return null; },
  });
  return {};
})();
