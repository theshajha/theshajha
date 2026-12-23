// One entry per painted place. After a trip: add a scene to gen-plates.mjs, paint it, run make-web.sh, add an entry here.
// at + tz = where the real weather and clock come from. Pictures live in /postcard/web/<id>-<weather>-<light>.webp.
// Fractions of the picture: horizon = where the sky ends; focus = the part a narrow screen keeps;
// fixed = the stretch of sky with something standing in it, which the wind must leave alone.
// note = the one line on the card that changes with the picture; the intro itself is in index.html.
window.PLACES = [
  {
    id: 'himachal', name: 'India', postmark: ['INDIA', 'HIMACHAL'], at: [32.04, 76.72], tz: 'Asia/Kolkata',
    horizon: .27, focus: .5, glider: true,
    note: "Himachal, one of my favourite places in India.",
  },
  {
    id: 'chiangmai', name: 'Chiang Mai', postmark: ['CHIANG MAI', '2025 / 2026'], at: [18.79, 98.98], tz: 'Asia/Bangkok',
    horizon: .3, focus: .28, fixed: [.36, 1], lanterns: true, rain: true,
    note: "It's your story. Write it however you like.",
  },
  {
    id: 'dubai', name: 'Dubai', postmark: ['DUBAI', '2023 / 2026'], at: [25.26, 55.3], tz: 'Asia/Dubai', clouds: 'Fog',
    horizon: .4, focus: .59, fixed: [.52, .61], boat: { kind: 'abra', from: .6, to: .97, y: .79, size: 1.25 },
    note: "I moved to Dubai with no job and nothing lined up. What if it works out?",
  },
  {
    id: 'newyork', name: 'New York', postmark: ['NEW YORK', '2026'], at: [40.7, -73.99], tz: 'America/New_York', rain: true,
    horizon: .36, focus: .69, fixed: [.6, 1], boat: { kind: 'ferry', from: .47, to: .7, y: .745, size: .9 },
    note: "New York sat on my list of places to visit. In 2026 I finally went.",
  },
  {
    id: 'sanfrancisco', name: 'San Francisco', postmark: ['SAN FRANCISCO', '2022 / 2026'], at: [37.83, -122.48], tz: 'America/Los_Angeles', clouds: 'Fog',
    horizon: .34, focus: .82, boat: { kind: 'sail', from: .4, to: .58, y: .63, size: .8, hideIn: 'clouds' },
    note: "The second time I came here, it was by road with a friend, through Bryce Canyon.",
  },
  {
    id: 'london', name: 'London', postmark: ['LONDON', '2024'], at: [51.505, -0.075], tz: 'Europe/London', rain: true,
    horizon: .42, focus: .64, fixed: [.5, 1], boat: { kind: 'ferry', from: .3, to: .55, y: .73, size: .8 },
    note: "I love meeting people from different walks of life. Everyone has a story worth hearing.",
  },
  {
    id: 'singapore', name: 'Singapore', postmark: ['SINGAPORE', '2022'], at: [1.285, 103.86], tz: 'Asia/Singapore', rain: true,
    horizon: .46, focus: .68, fixed: [.53, .78], boat: { kind: 'abra', from: .45, to: .8, y: .8, size: 1.1 },
    note: "People say you can't have everything. I disagree.",
  },
  {
    id: 'langkawi', name: 'Malaysia', postmark: ['LANGKAWI', '2025'], at: [6.35, 99.73], tz: 'Asia/Kuala_Lumpur', rain: true,
    horizon: .34, focus: .62, fixed: [.45, 1], boat: { kind: 'sail', from: .42, to: .66, y: .63, size: .8 },
    note: 'Kuala Lumpur in 2022, then Langkawi in 2025.',
  },
  {
    id: 'srilanka', name: 'Sri Lanka', postmark: ['COLOMBO', '2026'], at: [6.9, 79.85], tz: 'Asia/Colombo', rain: true,
    horizon: .54, focus: .6, fixed: [.58, 1], boat: { kind: 'sail', from: .14, to: .46, y: .66, size: .8 },
    note: 'I came here in 2026, looking for another place that feels like a second home.',
  },
];
// Been there, not painted yet: these are postmarks on the back of the card.
window.BEEN = [
  ['Bengaluru', 'home base'], ['Bangkok', '2023'], ['Phuket', '2023'], ['Ladakh', 'India'], ['Kodaikanal', 'India'], ['Kuala Lumpur', '2022'], ['Las Vegas', '2026'], ['Utah', '2026'],
];
window.COUNTRIES = 8;   // India, Thailand, UAE, United States, United Kingdom, Singapore, Malaysia, Sri Lanka
window.NEXT = ['Portugal', 'Da Nang'];
