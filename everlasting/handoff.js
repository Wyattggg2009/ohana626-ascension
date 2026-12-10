// One case file follows the Storybook into the premiere. These are public story cues,
// never a substitute for the control room's server clearance.
export const missingInventory = Object.freeze({
  reference: 'FILE 626',
  stamp: 'CASE CLOSED',
  finding: 'ONE ITEM NOT RECOVERED',
  receipt: 'ARCHIVE TRANSFER RECEIVED'
});

export function handoffMarkup(where) {
  const isFinalPage = where === 'storybook';
  return '<div class="oh-handoff" data-oh-handoff="626">' +
    '<div class="oh-handoff-mark" aria-hidden="true"><b>626</b><span>FILE</span></div>' +
    '<div><div class="oh-handoff-stamp">' + (isFinalPage ? missingInventory.stamp : 'STORYBOOK TRANSFER') +
    ' <span aria-hidden="true">·</span> ' + missingInventory.reference + '</div>' +
    '<h2 tabindex="-1" data-oh-handoff-title>One item not recovered</h2><p>' +
    (isFinalPage
      ? 'The Storybook is closed. Twenty memories are home, but the inventory doesn’t balance. The Federation forwarded the missing entry to the control room.'
      : 'The file you closed in the Storybook is here, still stamped “one item not recovered.” Next stop: the Facility 626 control room.') +
    '</p></div></div>';
}
