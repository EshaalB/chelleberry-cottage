// Pocket guides on the bookshelf. Short, practical, and careful with claims.
// Each page is { heading, body?: string, list?: string[], pairs?: [from, to][] }.

export const GUIDES = [
  {
    id: 'night',
    title: 'Stopping 2 AM Overthinking',
    color: 'lavender',
    intro:
      'In the middle of the night your problem-solving brain is tired, while the part of you that scans for danger is wide awake. Worries look bigger in the dark. A thought at 2 AM isn’t more true than the same thought at noon. It’s just louder.',
    pages: [
      {
        heading: 'What’s going on',
        body:
          'Overthinking usually means looping: going over the same problem again and again without getting any closer to an answer. Lying awake and worrying can also teach your brain that bed is the place for worrying, which makes the next night harder.',
      },
      {
        heading: 'Park the worry',
        body: 'Keep paper by the bed. Write the worry down in one line, then add the smallest next step and a time you’ll think about it properly, in daylight tomorrow.',
        list: ['“Rent is late” → “Email landlord. Tomorrow, 10 AM.”', 'Close the notebook. The worry has a time slot now; it doesn’t need the night.'],
      },
      {
        heading: 'Give your mind something boring',
        body:
          'Pick a calm word, like “BLANKET”. For each letter, picture as many unrelated things as you can that start with it. B gives you boat, button, banana… This kind of gentle, random imagining gives the looping part of the mind nothing to grip, and many people drift off part way through.',
      },
      {
        heading: 'If sleep won’t come',
        list: [
          'Don’t check the time. Clock-watching tends to add pressure.',
          'If you’ve been awake for what feels like twenty minutes, get up and sit somewhere dim. Read something dull, fold laundry, sip water. Go back to bed when you feel sleepy.',
          'Breathe out for longer than you breathe in, four in and six out, for a few minutes.',
          'Keep the phone face down. Bright screens and new information wake the brain back up.',
        ],
      },
      {
        heading: 'Worth knowing',
        body:
          'If nights like this happen most of the week for a few weeks, or the worries feel too heavy to hold, it’s worth talking to a doctor or someone you trust. Trouble sleeping is common and very treatable.',
      },
    ],
  },
  {
    id: 'kind',
    title: 'Self-Compassion Reframes',
    color: 'rose',
    intro:
      'Self-compassion means treating yourself the way you’d treat a good friend who was struggling. It isn’t letting yourself off the hook: research on self-compassion links it with bouncing back from setbacks and keeping going, more than harsh self-criticism does.',
    pages: [
      {
        heading: 'Three small parts',
        list: [
          'Kindness: speaking to yourself warmly instead of harshly.',
          'Common humanity: remembering that everybody struggles sometimes.',
          'Mindfulness: noticing “this is hard” without drowning in it or pretending it’s fine.',
        ],
      },
      {
        heading: 'Try saying it differently',
        pairs: [
          ['I’m so stupid.', 'I made a mistake. I’m someone who learns from them.'],
          ['Everyone else has it together.', 'Lots of people feel like this. I just can’t see inside them.'],
          ['I should be over this by now.', 'Feelings don’t run on a schedule. I’m allowed to still be in it.'],
          ['I ruined everything.', 'One thing went wrong. Not everything.'],
          ['I’m too much.', 'I have big feelings, and they make sense given what’s happening.'],
        ],
      },
      {
        heading: 'A friend’s voice',
        body:
          'When the inner critic starts, ask: what would I say to a friend in exactly this situation? Then say that to yourself, out loud if you can, or written down. It often feels awkward at first. That’s normal.',
      },
      {
        heading: 'A thirty-second pause',
        list: [
          'Put a hand on your chest or your arm. Warm, gentle pressure.',
          'Say: “This is a hard moment.”',
          'Then: “Hard moments are part of life.”',
          'Then: “May I be kind to myself right now.” Use any words that feel true to you.',
        ],
      },
    ],
  },
  {
    id: 'reset',
    title: 'Nervous System Reset',
    color: 'sage',
    intro:
      'When you’re stressed, your body shifts into alarm mode: a faster heart, quick shallow breaths, tight shoulders. It’s hard to think your way out of that. But the body has a few levers that can help it settle, and none of them need equipment.',
    pages: [
      {
        heading: 'Lengthen the out-breath',
        body:
          'Breathing out more slowly than you breathe in is one of the most reliable ways to calm down. Try in for four, out for six or eight, for a couple of minutes. The mat outside the kitchen can pace you.',
      },
      {
        heading: 'The double sigh',
        body:
          'Breathe in through your nose, then take a second small sip of air on top, then let it all out in a long, slow sigh through your mouth. One to three of these can take the edge off a tense moment quickly.',
      },
      {
        heading: 'Use your senses',
        list: [
          'Cool water on your face or wrists can slow things down.',
          'Look slowly around the room and name what you see. It tells your body you’re somewhere safe.',
          'Press your feet into the floor and notice the ground holding you.',
          'Hold something warm, like a mug or a hot water bottle.',
        ],
      },
      {
        heading: 'Let the body move it',
        list: [
          'Shake out your hands, then your arms and shoulders, for twenty seconds.',
          'Tense one muscle group for five seconds, fists, shoulders, feet, then let go and notice the difference.',
          'Breathe out for longer than you breathed in, a few times. Some people find a slow exhale soothing.',
          'A short walk, even around the room, helps burn off the restless energy.',
        ],
      },
      {
        heading: 'Worth knowing',
        body:
          'These are tools for the moment, not cures. If anxiety is often overwhelming or getting in the way of your days, a doctor or therapist can help. Asking is a good thing to do.',
      },
    ],
  },
  {
    id: 'boundaries',
    title: 'Healthy Boundaries',
    color: 'stone',
    intro:
      'A boundary is about what you will and won’t do, not about controlling anyone else. Good boundaries protect your energy and, surprisingly often, make relationships feel safer and warmer on both sides.',
    pages: [
      {
        heading: 'Signs you might need one',
        list: [
          'You feel a flash of dread or resentment when a certain name lights up your phone.',
          'You say yes and immediately wish you’d said no.',
          'You’re tired in a way that rest doesn’t fix.',
          'You find yourself explaining and apologising far more than the situation needs.',
        ],
      },
      {
        heading: 'Words you can borrow',
        list: [
          '“I can’t take that on right now.”',
          '“I’d love to help with this part, but not that part.”',
          '“Let me think about it and get back to you.”',
          '“I don’t reply to messages late at night. I’ll answer tomorrow.”',
          '“I’m not okay with being spoken to like that. I’m going to step away, and we can talk later.”',
        ],
      },
      {
        heading: 'Keep it short',
        body:
          'You don’t have to justify a boundary with a long explanation, long explanations invite debate. Kind, clear and brief is enough. If someone pushes, calmly repeat the same sentence.',
      },
      {
        heading: 'About the guilt',
        body:
          'Feeling guilty after setting a boundary is extremely common, especially if you’re used to keeping everyone happy. Guilt here usually means you’re doing something new, not something wrong. Start small, with low-stakes moments, and it gets easier.',
      },
    ],
  },
]
