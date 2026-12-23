// One entry per painted place. Pictures live in /postcard/web/<id>-<weather>-<light>.jpg.
// Fractions of the picture: horizon = where the sky ends; focus = the part a narrow screen keeps;
// fixed = the stretch of sky with something standing in it, which the wind must leave alone.
// note = the one line on the card that changes with the picture; the intro itself is in index.html.
window.PLACES = [
  {
    id: 'himachal', name: 'Himachal', postmark: ['HIMACHAL', 'INDIA'],
    horizon: .27, focus: .5, glider: true,
    note: "One of my favourite places in India.",
  },
  {
    id: 'chiangmai', name: 'Chiang Mai', postmark: ['CHIANG MAI', '2025 / 2026'],
    horizon: .3, focus: .28, fixed: [.36, 1], lanterns: true, rain: true,
    note: "It's your story. Write it however you like.",
  },
  {
    id: 'dubai', name: 'Dubai', postmark: ['DUBAI', '2023 / 2026'], clouds: 'Fog',
    horizon: .4, focus: .59, fixed: [.52, .61], boat: { kind: 'abra', from: .6, to: .97, y: .79, size: 1.25 },
    note: "I moved to Dubai with no job and nothing lined up. What if it works out?",
  },
  {
    id: 'newyork', name: 'New York', postmark: ['NEW YORK', '2026'], rain: true,
    horizon: .36, focus: .69, fixed: [.6, 1], boat: { kind: 'ferry', from: .47, to: .7, y: .745, size: .9 },
    note: "New York sat on my list of places to visit. In 2026 I finally went.",
  },
  {
    id: 'sanfrancisco', name: 'San Francisco', postmark: ['SAN FRANCISCO', '2022 / 2026'], clouds: 'Fog',
    horizon: .34, focus: .82, boat: { kind: 'sail', from: .4, to: .58, y: .63, size: .8, hideIn: 'clouds' },
    note: "The second time I came here, it was by road with a friend, through Bryce Canyon.",
  },
];
// Been there, not painted yet: these are postmarks on the back of the card.
window.BEEN = [
  ['Bengaluru', 'home base'], ['London', '2024'], ['Singapore', '2022'], ['Bangkok', '2023'], ['Sri Lanka', '2026'], ['Las Vegas', '2026'],
  ['Ladakh', 'India'], ['Phuket', '2023'], ['Kuala Lumpur', '2022'], ['Utah', '2026'], ['Kodaikanal', 'India'], ['Langkawi', '2025'],
];
window.NEXT = ['Portugal', 'Da Nang'];
