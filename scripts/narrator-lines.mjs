import {reactions,restartReaction,forbiddenLines,idleLine,skipLine,backLine,choiceReaction} from '../everlasting/narrator.js';
import {propLines,quizQuestions} from '../everlasting/bonus-games.js';
const lines=[
 ...Object.values(reactions).flat(),...forbiddenLines,...[1,2,3].map(restartReaction),
 idleLine,skipLine,backLine,choiceReaction('',0),...propLines,
 ...quizQuestions.flatMap(q=>['Correct! '+q.comment,'A creative answer. '+q.comment]),
 'The narrator has prepared a perfectly normal story. Allegedly.',
 'The narrator has been given a microphone. This was a mistake.',
 'A sequel? I had just started the credits.',
 'The credits have been interrupted. I shall be filing a complaint.',
 'No more jokes for a moment. This part matters.',
 'Another sequel? I need to update my employment contract.',
 'A rematch. This time I shall pretend to be a fair host.'
];
console.log(JSON.stringify([...new Set(lines)]));
