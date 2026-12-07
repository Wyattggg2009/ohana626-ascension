// Optional, local mini-games for the fourth act. Never block the film.
export const propNames=['Trophy','Button','Fish badge'];
export const propLines=['This trophy was awarded for outstanding participation in standing still.','The button is not plugged in. It still has more authority than I do.','The fish badge says Senior Executive Bubble. I am not making that up.'];
export const quizQuestions=[
 {q:'How many fish does it take to narrate a movie?',a:['One very ambitious fish','Seven fish and a clipboard','Nobody knows'],correct:2,comment:'Nobody knows. I refuse to conduct the experiment.'},
 {q:'What is the narrator most qualified to do?',a:['Narrate','Make a galaxy-sized cake','Repair a router'],correct:0,comment:'Finally, a question about my qualifications.'},
 {q:'What is the real reason for the adventure?',a:['Paperwork','Making someone smile','Selling imaginary pizza'],correct:1,comment:'A surprisingly lovely answer.'}
];
export function answerQuiz(index,score,answer){
 const q=quizQuestions[index];
 if(!q||!Number.isInteger(answer)||answer<0||answer>=q.a.length)return null;
 const correct=answer===q.correct;
 return {index:index+1,score:score+Number(correct),line:(correct?'Correct! ':'A creative answer. ')+q.comment};
}
