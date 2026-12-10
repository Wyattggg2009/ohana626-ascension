// Only illustration paths live in the public bundle. The names, stories and
// recordings are still read from the authorized gift.
const drawings = {
  chair: '<path d="M32 25h26l5 28H34zM34 53h33l3 9H32zM36 62l-5 13m35-13 6 13M31 32h-8m47 0h6"/><path d="M39 33h13m-12 7h13" opacity=".55"/>',
  slip: '<path d="M22 24h51l-5 43H27zM30 33h36M34 45h9m7 0h10m-26 9h9m7 0h10"/><path d="M34 20v10m26-10v10"/>',
  note: '<path d="M24 26h35l11 12v30H24zM59 26v13h11M33 48h28m-28 8h23m-23 7h16"/>',
  receiver: '<path d="M27 49c-4-7 6-18 17-24s25-6 28 2l2 9-15 5-6-7c-5 1-12 5-15 9l3 9-12 8zM38 62c5 11 19 12 29 5"/>',
  wave: '<path d="M14 48h13l5-11 8 22 9-35 8 35 7-23 5 12h13"/><path d="M16 21h64v52H16z" opacity=".4"/>',
  chat: '<path d="M19 27h43v28H38L27 65V55h-8zM69 37h9v28h-9v8l-11-8H43v-5M28 38h25m-25 7h17"/>',
  green: '<circle cx="48" cy="48" r="21" fill="#6f9c77"/><path d="M31 36q16 14 28 7t-1-9M28 51q20-6 38 10M18 58q14 8 39-5t22-16"/>',
  blue: '<circle cx="48" cy="48" r="21" fill="#537caa"/><path d="M29 44q18 3 33-10M30 55q17-7 36-4M23 22h8m-4-4v8m42 44h7m-3-4v8"/>',
  gold: '<circle cx="48" cy="48" r="21" fill="#b98141"/><path d="M33 38q12 5 29 1M30 51q20 6 35 0M35 60q14 3 25-1M17 63q18 4 45-8t17-18"/>',
  basket: '<path d="M27 39h42l-6 28H33zM35 38c0-23 26-23 26 0M32 48h32m-30 9h28m-21-17 2 26m11-26-2 26"/>',
  bunny: '<path d="M33 39c-8-12-7-25-2-25 7 0 9 15 11 19h11c1-6 6-20 12-19 5 1 3 16-3 25 14 12 4 27-14 27S19 51 33 39zM38 49h1m18 0h1m-14 7 4 3 4-3"/><path d="M27 54l-8 2m51-2 8 2"/>',
  fileA: '<path d="M21 34h21l6 6h28v28H21zM31 50h33m-33 8h19"/><circle cx="60" cy="27" r="9"/><path d="M57 27h6"/>',
  fileB: '<path d="M21 34h21l6 6h28v28H21zM31 50h33m-33 8h19"/><circle cx="60" cy="27" r="9"/><path d="M56 27l3 3 5-6"/>',
  verdict: '<path d="M20 26h56v44H20zM28 34h40v28H28zM35 46h26m-24 8h22M25 22l7-5m34 56 7 4"/>',
  seal: '<path d="M20 47h56v24H20zM20 47l28-22 28 22M20 71l19-14m37 14L57 57M20 47l28 16 28-16"/><path d="M39 42V32h18v10m-14-5h10"/>',
};
const sceneProps = {
  hello: ['chair', 'slip', 'note'], line: ['receiver', 'wave', 'chat'],
  studio: ['green', 'blue', 'gold'], baskets: ['basket', 'bunny'],
  office: ['fileA', 'fileB', 'verdict'], envelope: ['seal'],
};

export function propPlateArt(roomId, index) {
  const key = sceneProps[roomId]?.[index];
  if (!Object.hasOwn(drawings, key)) return '';
  return '<svg data-prop-art="' + key + '" viewBox="0 0 96 86" focusable="false" aria-hidden="true">' + drawings[key] + '</svg>';
}

export function propPlate(roomId, index) {
  const art = propPlateArt(roomId, index);
  return '<span class="er-prop-plate" data-er-prop-plate' + (art ? '' : ' hidden') + '>' + art + '</span>';
}

export function changePropPlate(root, roomId, index) {
  const plate = root.querySelector('[data-er-prop-plate]');
  if (!plate) return;
  const art = propPlateArt(roomId, index);
  plate.innerHTML = art;
  plate.hidden = !art;
}
