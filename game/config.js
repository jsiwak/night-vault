// =====================================================================
// NIGHT VAULT - GAME SETTINGS
// Every number, name and label in the game lives in this file.
// To rebalance the game, or re-skin it for another client, edit this file
// (and map.js for the drawing of the building).
//
// Format rules (so the Python balance checker can read it too):
//   - Comments must be on their own line and start with //
//   - Use double quotes, and no comma after the last item in a list
//
// All figures are ILLUSTRATIVE ASSUMPTIONS for a fictional client
// (Halden Microsystems). They are not real product specifications.
// =====================================================================
window.CONFIG = {
  "client": {
    "name": "Halden Microsystems",
    "product": "H-Series",
    "gameTitle": "Night Vault",
    "tagline": "Keep the vault safe until dawn.",
    "endMessage": "Fast enough, and still running at dawn. That's the balance of speed, power, cost and accuracy the H-Series is built for.",
    "revealTitle": "New chip on the market",
    "revealLine": "Low-power edge AI from Halden Microsystems.",
    "ctaLabel": "See H-Series specs",
    "ctaNote": "In a real launch, this opens the H-Series datasheet. No form, no sign-up."
  },

  // The shared backup battery. Every camera draws from it all night.
  // If total draw is more than the capacity, the battery dies before dawn
  // and EVERY camera goes dark at the same moment.
  "battery": {
    "capacity": 24,
    "warnAt": 0.2
  },

  // A night runs from 10 PM to 6 AM (8 hours).
  // realSecondsPerNight = how long the night takes to play on screen.
  // jitterHours = each robber arrives up to this many hours earlier or later than listed (random each game).
  "night": {
    "startHour": 22,
    "hours": 8,
    "realSecondsPerNight": 28,
    "jitterHours": 0.5
  },

  // door = where robbers stop to grab a bag (on the vault's bottom wall)
  "vault": {
    "bags": 5,
    "bagValue": 50000,
    "door": [200, 238]
  },

  // Swapping a chip gives back this share of the old chip's price. Moving is free.
  "sellRefund": 0.5,

  // The three chips. Only the H-Series is the client's product.
  // Each one is best at exactly one thing: Raptor = fastest, H-Series = lowest power, ValueCam = cheapest.
  //   price        = cost to buy one camera with this chip ($)
  //   power        = battery units used per night
  //   alertTime    = seconds the chip needs to raise an alarm once a robber is in view
  //   seesDisguise = can it tell a disguised robber from staff?
  //   fromNight    = the first night the chip can be bought (the H-Series arrives on night 3)
  "chips": [
    {
      "id": "raptor",
      "name": "Raptor X",
      "maker": "Competitor (fictional)",
      "isClient": false,
      "price": 300,
      "power": 8,
      "alertTime": 0.5,
      "seesDisguise": true,
      "fromNight": 1,
      "color": "#ff8a3d",
      "letter": "R"
    },
    {
      "id": "hseries",
      "name": "H-Series",
      "maker": "Halden Microsystems",
      "isClient": true,
      "price": 260,
      "power": 2.5,
      "alertTime": 1.2,
      "seesDisguise": true,
      "fromNight": 3,
      "color": "#2fd1b2",
      "letter": "H"
    },
    {
      "id": "valuecam",
      "name": "ValueCam",
      "maker": "Budget brand (fictional)",
      "isClient": false,
      "price": 120,
      "power": 3,
      "alertTime": 1.2,
      "seesDisguise": false,
      "fromNight": 1,
      "color": "#b9c4cf",
      "letter": "V"
    }
  ],

  // Robber types.
  //   inView    = seconds the robber is visible to the camera at that entry point
  //   disguised = looks like staff (a chip that cannot see disguises lets them pass)
  //   speed     = how fast they move on screen once past the camera (map units per second)
  "robberTypes": {
    "normal":    { "label": "Robber",           "inView": 3.0, "disguised": false, "speed": 170 },
    "disguised": { "label": "Disguised robber", "inView": 3.0, "disguised": true,  "speed": 170 },
    "sprinter":  { "label": "Sprinter",         "inView": 0.8, "disguised": false, "speed": 340 }
  },

  // Entry points. x and y are positions on a 400 x 400 floor plan.
  //   opensNight = the night this entry point first appears (1 to 5). Before that it is hidden.
  //   object     = how map.js draws it
  //   inside     = robbers appear here (vent, tunnel, elevator) instead of walking in from outside
  //   labelAt    = where the name is written on the map
  //   path       = the route a robber takes from here to the vault door, through the hallways
  //   tag        = small sign shown next to the name from tagFromNight on (who uses this way in)
  "entries": [
    { "id": "front",    "name": "Front door",     "object": "glassDoors", "x": 200, "y": 364, "opensNight": 1, "inside": false, "labelAt": [200, 337],
      "path": [[200, 300], [200, 257], [200, 238]] },
    { "id": "back",     "name": "Back door",      "object": "door",       "x": 200, "y": 36,  "opensNight": 1, "inside": false, "labelAt": [200, 74], "tag": "STAFF", "tagFromNight": 2,
      "path": [[200, 80], [200, 124], [135, 124], [135, 257], [200, 257], [200, 238]] },
    { "id": "window",   "name": "Side window",    "object": "window",     "x": 36,  "y": 193, "opensNight": 2, "inside": false, "labelAt": [72, 231],
      "path": [[80, 193], [135, 193], [135, 257], [200, 257], [200, 238]] },
    { "id": "roof",     "name": "Roof vent",      "object": "vent",       "x": 330, "y": 78,  "opensNight": 3, "inside": true,  "labelAt": [330, 115],
      "path": [[290, 72], [265, 92], [265, 124], [265, 257], [200, 257], [200, 238]] },
    { "id": "tunnel",   "name": "Floor tunnel",   "object": "tunnel",     "x": 77,  "y": 321, "opensNight": 3, "inside": true,  "labelAt": [77, 294],
      "path": [[100, 310], [150, 310], [192, 286], [200, 257], [200, 238]] },
    { "id": "bay",      "name": "Loading bay",    "object": "shutter",    "x": 364, "y": 193, "opensNight": 4, "inside": false, "labelAt": [328, 231], "tag": "RUNNERS", "tagFromNight": 4,
      "note": "Anyone running through here is in view for under a second.",
      "path": [[320, 193], [265, 193], [265, 257], [200, 257], [200, 238]] },
    { "id": "elevator", "name": "Elevator shaft", "object": "elevator",   "x": 323, "y": 321, "opensNight": 5, "inside": true,  "labelAt": [323, 294], "tag": "STAFF", "tagFromNight": 5,
      "path": [[300, 310], [255, 310], [208, 286], [200, 257], [200, 238]] }
  ],

  // The five nights.
  //   budget  = money added before the night (unspent budget carries over)
  //   intel   = one short line shown before the night (what to expect, never the answer)
  //   robbers = who comes, when and where
  //     hour  = hours after 10 PM (0 = 10 PM, 8 = 6 AM)
  //     entry = an entry id, or "random" = any open way in except the loading bay (picked each game)
  // Ordinary robbers on older doors come through a random door; robbers who test a NEW way in,
  // the fake cleaner (staff doors) and the sprinter (loading bay) always use their listed door.
  // Disguised robbers pose as the night cleaner, so they only use the staff doors (back door, elevator).
  // Every night has at least one robber after 4 AM, so a battery that dies early always costs something.
  "nights": [
    {
      "budget": 600,
      "intel": "Two ways in tonight. More open every night.",
      "robbers": [
        { "hour": 2.5, "entry": "front", "type": "normal" },
        { "hour": 6.5, "entry": "back",  "type": "normal" }
      ]
    },
    {
      "budget": 300,
      "intel": "A robber may pose as the night cleaner. Cleaners use the back door.",
      "robbers": [
        { "hour": 1.5, "entry": "random", "type": "normal" },
        { "hour": 4.0, "entry": "back",   "type": "disguised" },
        { "hour": 7.0, "entry": "window", "type": "normal" }
      ]
    },
    {
      "budget": 600,
      "intel": "Two new ways in tonight.",
      "robbers": [
        { "hour": 1.0, "entry": "roof",   "type": "normal" },
        { "hour": 3.0, "entry": "back",   "type": "disguised" },
        { "hour": 5.0, "entry": "tunnel", "type": "normal" },
        { "hour": 6.9, "entry": "random", "type": "normal" }
      ]
    },
    {
      "budget": 250,
      "intel": "The loading bay opens. Watch for anyone running.",
      "robbers": [
        { "hour": 1.0, "entry": "random", "type": "normal" },
        { "hour": 2.5, "entry": "bay",    "type": "sprinter" },
        { "hour": 4.5, "entry": "back",   "type": "disguised" },
        { "hour": 6.6, "entry": "random", "type": "normal" },
        { "hour": 7.4, "entry": "random", "type": "normal" }
      ]
    },
    {
      "budget": 200,
      "intel": "Every way in is open. Cleaners use the elevator too.",
      "robbers": [
        { "hour": 1.0, "entry": "random",   "type": "normal" },
        { "hour": 2.5, "entry": "bay",      "type": "sprinter" },
        { "hour": 4.0, "entry": "back",     "type": "disguised" },
        { "hour": 5.5, "entry": "elevator", "type": "disguised" },
        { "hour": 6.9, "entry": "random",   "type": "normal" },
        { "hour": 7.5, "entry": "bay",      "type": "sprinter" }
      ]
    }
  ]
};
