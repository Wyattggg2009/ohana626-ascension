import { filmUrl } from './event-films.js';
import { comedy } from './comedy.js?v=narrator-3';
import { narratorMovies } from './narrator-ready.js?v=narrator-3';

const choice = (label, next) => ({ label,next });
const endings = {
  constellation:['lookout','The New Constellation','Your light follows the stars. By morning, the valley has a new constellation that marks a safe path over the ridge.'],
  sunrise:['lookout','First Light','You keep the signal pointed east until dawn. The first morning transmission reaches a town that thought its receiver was broken.'],
  echo:['grotto','The Echo Beneath','You answer the final chime. The cavern sends it back in a new rhythm, and the lanterns on the far shore blink in time.'],
  contact:['observatory','First Contact','A little station flashes back from the rings. You send a second greeting and wait long enough to receive a name.'],
  orbit:['observatory','The Ring Route','You trace a path through the rings and send it to the ships below. One by one, their lights follow your route home.'],
  starlight:['portal','Letter to the Stars','The message crosses the gate in a bright arc. Years from now, the next traveler will hear exactly what you chose to say.'],
  keeper:['courtyard','Keeper of the Lanterns','The last lantern stays lit. You hang it just outside the gate, where anyone coming home can see it.'],
  garden:['courtyard','The Night Garden','You plant the spark beside the pool. By the time the stars fade, a row of small golden flowers has opened along the wall.'],
  reunion:['bridge','Lights Across the Water','You switch the bridge lights on in order. A familiar silhouette appears at the far end and starts walking toward you.'],
  beacon:['portal','The Beacon Keeper','You stay at the gate until the last traveler crosses. When you turn the light off, the next keeper is already there.'],
  rescue:['bridge','The Last Relay','The relay clicks just in time. One small ship answers, passes the gate, and circles back so you can see its thanks.'],
  home:['grotto','The Long Way Home','The echo leads to a path behind the cavern. You take it slowly and reach the courtyard just as the evening lamps are lit.']
};

export const adventureScenes = {
  bridge:{
    film:'bridge',title:'Signal Bridge',
    story:'The last relay wakes and sends three signals. One reaches the portal, one sinks below the bridge, and one follows the lantern road.',
    choices:[
      choice('Follow the signal through the gate','portal'),
      choice('Follow the echo below the bridge','grotto'),
      choice('Take the lantern road','courtyard')
    ]
  },
  portal:{
    film:'portal',title:'Through the Gate',
    story:'You catch a spark as the gate closes. It is bright enough to send a signal from the ridge, reach the telescope, or restore a relay.',
    choices:[
      choice('Climb to the windward lookout','lookout'),
      choice('Carry the spark to the telescope','observatory'),
      choice('Follow the flickering relays','relay')
    ]
  },
  grotto:{
    film:'grotto',title:'Tideglass Grotto',
    story:'Three chimes answer your steps. You can follow them up to the telescope, carry them toward the valley, or bring the sound home.',
    choices:[
      choice('Track the high note to the telescope','observatory'),
      choice('Follow the low note to the valley','lookout'),
      choice('Bring the chimes to the lantern court','sanctuary')
    ]
  },
  courtyard:{
    film:'courtyard',title:'The Lantern Court',
    story:'Some of the lanterns are still dark. Their wicks respond to the signal. You could stay here, carry its warmth to the ridge, or help at the bridge.',
    choices:[
      choice('Stay and light the courtyard','sanctuary'),
      choice('Carry the warm light up to the ridge','lookout'),
      choice('Help the stragglers at the relays','relay')
    ]
  },
  lookout:{
    film:'lookout',title:'Valley of Light',
    story:'The wind lifts the light from your hands. You have time to decide where to send it.',
    choices:[
      choice('Release the light into the stars','constellation'),
      choice('Send a greeting toward the dawn','sunrise'),
      choice('Answer the echo in the cavern','echo')
    ]
  },
  observatory:{
    film:'observatory',title:'Farline Observatory',
    story:'The telescope finds a listening post and a safe channel through the rings. Beyond both, the gate is still open.',
    choices:[
      choice('Say hello to the listening post','contact'),
      choice('Chart a safe route through the rings','orbit'),
      choice('Send a message beyond the gate','starlight')
    ]
  },
  sanctuary:{
    film:'courtyard',title:'The Quiet Court',
    story:'There is one spark left. A dark lantern, the garden, and the path across the water all need it.',
    choices:[
      choice('Light the lamp at the gate','keeper'),
      choice('Leave the spark beside the pool','garden'),
      choice('Turn the bridge lights on for a friend','reunion')
    ]
  },
  relay:{
    film:'bridge',title:'The Signal Relay',
    story:'Three signals overlap in your headset. One asks you to guide the crossing, one needs a last relay, and one sounds like a familiar chime.',
    choices:[
      choice('Keep the gate open for the last traveler','beacon'),
      choice('Send power to the stranded ship','rescue'),
      choice('Follow the familiar chime home','home')
    ]
  },
  ...Object.fromEntries(Object.entries(endings).map(([id,[film,title,story]])=>
    [id,{ id,film,title,story,ending:title }]))
};

// Expanded second act, while keeping every previous route and ID.
const bonusScenes = {
  "office": {
    "film": "bridge",
    "choices": [
      {
        "next": "bureaucracy"
      },
      {
        "next": "refund"
      },
      {
        "next": "director"
      }
    ]
  },
  "audition": {
    "film": "courtyard",
    "choices": [
      {
        "next": "fishstar"
      },
      {
        "next": "alarm"
      },
      {
        "next": "review"
      }
    ]
  },
  "kitchen": {
    "film": "grotto",
    "choices": [
      {
        "next": "cake"
      },
      {
        "next": "pizza"
      },
      {
        "next": "dishes"
      }
    ]
  },
  "court": {
    "film": "observatory",
    "choices": [
      {
        "next": "guilty"
      },
      {
        "next": "innocent"
      },
      {
        "next": "apology"
      }
    ]
  },
  "secret": {
    "film": "portal",
    "choices": [
      {
        "next": "office"
      },
      {
        "next": "audition"
      },
      {
        "next": "kitchen"
      }
    ]
  },
  "bureaucracy": {
    "film": "bridge",
    "ending": "Ending: The Paperwork Apocalypse",
    "bonus": true
  },
  "refund": {
    "film": "bridge",
    "ending": "Ending: Refund Denied",
    "bonus": true
  },
  "director": {
    "film": "portal",
    "ending": "Ending: Bella Takes Over",
    "bonus": true
  },
  "fishstar": {
    "film": "grotto",
    "ending": "Ending: Fish Takes the Mic",
    "bonus": true
  },
  "alarm": {
    "film": "observatory",
    "ending": "Ending: Beep Beep Beep",
    "bonus": true
  },
  "review": {
    "film": "courtyard",
    "ending": "Ending: Narrator Performance Review",
    "bonus": true
  },
  "cake": {
    "film": "courtyard",
    "ending": "Ending: Cake of Questionable Origin",
    "bonus": true
  },
  "pizza": {
    "film": "grotto",
    "ending": "Ending: The Pizza Dimension",
    "bonus": true
  },
  "dishes": {
    "film": "bridge",
    "ending": "Ending: The Narrator Washes Up",
    "bonus": true
  },
  "guilty": {
    "film": "observatory",
    "ending": "Ending: Guilty of Dramatic Pauses",
    "bonus": true
  },
  "innocent": {
    "film": "observatory",
    "ending": "Ending: Definitely Innocent",
    "bonus": true
  },
  "apology": {
    "film": "grotto",
    "ending": "Ending: The Great Fish Apology",
    "bonus": true
  }
};
Object.assign(adventureScenes,bonusScenes);
const extraChoices = {
  "bridge": [
    "Enter the suspicious extra chapter",
    "secret"
  ],
  "lookout": [
    "Ignore the stars and take the narrator to court",
    "court"
  ],
  "observatory": [
    "Send the narrator to the complaints office",
    "office"
  ],
  "sanctuary": [
    "Hold auditions for a new narrator",
    "audition"
  ],
  "relay": [
    "Quit maintenance and open a cooking show",
    "kitchen"
  ]
};
for (const [id,[label,next]] of Object.entries(extraChoices)) adventureScenes[id].choices.push({label,next});
const thirdActScenes = {
  "studio": {
    "film": "bridge",
    "act": 3,
    "choices": [
      {
        "next": "bloopers"
      },
      {
        "next": "gameshow"
      },
      {
        "next": "credits"
      },
      {
        "next": "anniversary"
      }
    ]
  },
  "bloopers": {
    "film": "portal",
    "act": 3,
    "choices": [
      {
        "next": "outtake"
      },
      {
        "next": "pause"
      },
      {
        "next": "fishcut"
      }
    ]
  },
  "gameshow": {
    "film": "observatory",
    "act": 3,
    "choices": [
      {
        "next": "prize"
      },
      {
        "next": "quiz"
      },
      {
        "next": "biscuit"
      }
    ]
  },
  "credits": {
    "film": "courtyard",
    "act": 3,
    "choices": [
      {
        "next": "creditloop"
      },
      {
        "next": "producer"
      },
      {
        "next": "anniversary"
      }
    ]
  },
  "outtake": {
    "film": "bridge",
    "act": 3,
    "ending": "Ending: Take 627",
    "bonus": true
  },
  "pause": {
    "film": "lookout",
    "act": 3,
    "ending": "Ending: The Longest Dramatic Pause",
    "bonus": true
  },
  "fishcut": {
    "film": "grotto",
    "act": 3,
    "ending": "Ending: The Fish Cut",
    "bonus": true
  },
  "prize": {
    "film": "portal",
    "act": 3,
    "ending": "Ending: A Brand New Nothing",
    "bonus": true
  },
  "quiz": {
    "film": "observatory",
    "act": 3,
    "ending": "Ending: The Narrator Loses His Own Quiz",
    "bonus": true
  },
  "biscuit": {
    "film": "courtyard",
    "act": 3,
    "ending": "Ending: The Biscuit Heist",
    "bonus": true
  },
  "creditloop": {
    "film": "portal",
    "act": 3,
    "ending": "Ending: Executive Credits Forever",
    "bonus": true
  },
  "producer": {
    "film": "bridge",
    "act": 3,
    "ending": "Ending: The Producer Is a Button",
    "bonus": true
  },
  "anniversary": {
    "film": "lookout",
    "act": 3,
    "ending": "The real ending: The Story Was Never Mine",
    "bonus": true
  }
};
Object.assign(adventureScenes,thirdActScenes);
const thirdActChoices = {
  "secret": [
    "Find the unauthorized film studio",
    "studio"
  ],
  "office": [
    "Send the complaint to the credits department",
    "credits"
  ],
  "audition": [
    "Make a blooper reel instead",
    "bloopers"
  ],
  "kitchen": [
    "Turn the cooking show into a game show",
    "gameshow"
  ],
  "court": [
    "Sentence the narrator to read the credits",
    "credits"
  ]
};
for (const [id,[label,next]] of Object.entries(thirdActChoices)) adventureScenes[id].choices.push({label,next});
const fourthActScenes = {
  "headquarters": {
    "film": "bridge",
    "act": 4,
    "choices": [
      {
        "next": "props"
      },
      {
        "next": "quizshow"
      },
      {
        "next": "timeoffice"
      },
      {
        "next": "newsdesk"
      },
      {
        "next": "farewell"
      }
    ]
  },
  "props": {
    "film": "courtyard",
    "act": 4,
    "choices": [
      {
        "next": "trophy"
      },
      {
        "next": "fishboss"
      },
      {
        "next": "giftshop"
      }
    ]
  },
  "quizshow": {
    "film": "observatory",
    "act": 4,
    "choices": [
      {
        "next": "scoreboard"
      },
      {
        "next": "rules"
      },
      {
        "next": "buzzer"
      }
    ]
  },
  "timeoffice": {
    "film": "portal",
    "act": 4,
    "choices": [
      {
        "next": "rewind"
      },
      {
        "next": "future"
      },
      {
        "next": "standoff"
      }
    ]
  },
  "newsdesk": {
    "film": "lookout",
    "act": 4,
    "choices": [
      {
        "next": "weather"
      },
      {
        "next": "interview"
      },
      {
        "next": "correction"
      }
    ]
  },
  "trophy": {
    "film": "bridge",
    "act": 4,
    "ending": "Ending: Best Supporting Button",
    "bonus": true
  },
  "fishboss": {
    "film": "grotto",
    "act": 4,
    "ending": "Ending: Chief Executive Fish",
    "bonus": true
  },
  "giftshop": {
    "film": "courtyard",
    "act": 4,
    "ending": "Ending: The Gift Shop Sold Nothing",
    "bonus": true
  },
  "scoreboard": {
    "film": "observatory",
    "act": 4,
    "ending": "Ending: A Million Useless Points",
    "bonus": true
  },
  "rules": {
    "film": "bridge",
    "act": 4,
    "ending": "Ending: The Rulebook Is a Napkin",
    "bonus": true
  },
  "buzzer": {
    "film": "portal",
    "act": 4,
    "ending": "Ending: Buzzing Is a Full-Time Job",
    "bonus": true
  },
  "rewind": {
    "film": "portal",
    "act": 4,
    "ending": "Ending: Yesterday's Tomorrow",
    "bonus": true
  },
  "future": {
    "film": "observatory",
    "act": 4,
    "ending": "Ending: The Year 6260",
    "bonus": true
  },
  "standoff": {
    "film": "lookout",
    "act": 4,
    "ending": "Ending: The Plot Waits Patiently",
    "bonus": true
  },
  "weather": {
    "film": "lookout",
    "act": 4,
    "ending": "Ending: A Chance of Dramatic Wind",
    "bonus": true
  },
  "interview": {
    "film": "grotto",
    "act": 4,
    "ending": "Ending: The Fish Declines to Comment",
    "bonus": true
  },
  "correction": {
    "film": "bridge",
    "act": 4,
    "ending": "Ending: We Apologize for Everything",
    "bonus": true
  },
  "farewell": {
    "film": "lookout",
    "act": 4,
    "ending": "The final final final ending: A Little Universe for You",
    "bonus": true
  }
};
Object.assign(adventureScenes,fourthActScenes);
const fourthActChoices = {
  "studio": [
    "Visit the Department of Unnecessary Sequels",
    "headquarters"
  ],
  "bloopers": [
    "Investigate the suspicious props",
    "props"
  ],
  "gameshow": [
    "Demand a proper quiz",
    "quizshow"
  ],
  "credits": [
    "Travel back in time to escape the credits",
    "timeoffice"
  ]
};
for (const [id,[label,next]] of Object.entries(fourthActChoices)) adventureScenes[id].choices.push({label,next});
// Preserve route IDs and checkpoints; change only the story presentation.
for (const [id,node] of Object.entries(adventureScenes)) {
  const [title,story,quip,labels] = comedy[id];
  Object.assign(node,{id,title,story,quip});
  if (node.ending) node.ending=title;
  if (labels) node.choices=node.choices.map((option,index)=>({...option,label:labels[index]}));
}

export const endingCount = Object.values(adventureScenes).filter(scene=>scene.ending).length;

export function validTrail(value) {
  const trail=['bridge'];
  if (!Array.isArray(value) || value[0] !== 'bridge') return trail;
  for (const id of value.slice(1)) {
    if (!adventureScenes[trail.at(-1)].choices?.some(option=>option.next===id)) break;
    trail.push(id);
  }
  return trail;
}

export function nextFilmChoice(trail,position,total,finished=false) {
  const node=adventureScenes[trail.at(-1)];
  if (!node?.choices) return undefined;
  const threshold=[0,Math.floor((total-1)/3),Math.floor((total-1)*2/3),Math.floor((total-1)*5/6),Math.floor((total-1)*11/12),Math.floor((total-1)*23/24)][Math.min(trail.length-1,5)];
  return finished || position>=threshold ? node : undefined;
}

export function storyFilmUrl(node) {
  if (node.ending && !node.bonus) return new URL('./world-assets/films/endings/'+node.id+'.mp4',import.meta.url).href;
  return filmUrl(node.film,'720p');
}

export const clipPoster = id => new URL('./world-assets/films/'+id+'-poster.webp',import.meta.url).href;

export function playableFilmUrl(node) {
  if (node.id && narratorMovies.includes(node.id)) {
    return new URL('./world-assets/films/narrator/'+node.id+'.mp4',import.meta.url).href;
  }
  const url=storyFilmUrl(node);
  return node.id ? url+'?scene='+encodeURIComponent(node.id) : url;
}
export function originalFilmUrl(node) { return storyFilmUrl(node); }
