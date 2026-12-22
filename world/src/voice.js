// What the narrator says, by scene and by the line on screen when it is said.
// The key is the line itself, so a line that changes loses its voice instead of
// getting the wrong one; tests/voice.mjs lists any that no longer match. Numbers
// in a line may differ from visit to visit, so they are not compared.
// Each entry is [recording in assets/voice, the words].
export const voice={
 ridge:{
  "A wind turbine has stopped.":["ridge-1","This wind turbine is healthy, and it has stopped. The reason is a piece of metal the size of your hand. You are looking through it."],
  "One cracked mount. Lift it out.":["ridge-2","One cracked mount, so one sensor can no longer be trusted. The blades are also the brakes, and the turbine will not run on a guess."],
  "You can't buy a new one. The maker stopped selling it.":["ridge-4","You can't buy a new one. The maker stopped selling it, and there is no drawing. But the next blade still has a good one."],
  "Six old turbines, three blades each, two spares. Make 20.":["ridge-3","Six old turbines, eighteen blades, two spares. Twenty parts. Far too few for a big factory to stop for. That is the problem we want to solve."],
 },
 weeks:{
  "Cut for 46 minutes. Ready in three weeks.":["weeks-1","Forty-six minutes of cutting, and three weeks to get it. Almost all of that is waiting for somebody to price it, plan it, hold it and measure it."],
  "31 hours. Same mill, same speed.":["weeks-2","Nothing here cut any faster. All we took away was the waiting."],
 },
 read:{
  "42 millimetres. But how tight?":["read-1","The scan says forty-two millimetres. No machine cuts exactly forty-two. So before anything is cut, the software asks the one question that matters. How tight should it be?"],
  "Any size in this ring works: 0.025 mm to spend.":["read-2","So there are twenty-five thousandths of a millimetre to spend. Gripping it, cutting it and heat will each use some up. Watch where it goes."],
 },
 hold:{
  "Here are 400 ways to hold it.":["hold-1","Here are four hundred ways to grip the same block. The same cut is about to push on all of them at once."],
  "61 are left standing.":["hold-2","Most of them failed. They slid, tipped over, hit the jaw, or sprang out of shape. The software keeps the grip with the most room to spare."],
 },
 cut:{
  "Now the seat. Listen to it.":["cut-1","That scream is the cutter shaking against the metal. A good machinist fixes it by ear, after years of practice. Turn the speed, and try to find the quiet."],
  "FORGE listened three times, on metal it was removing anyway.":["cut-2","It heard its own cut, worked out a better speed, and tried again. That is the skill we want to give every machine."],
 },
 check:{
  "The seat should be 42.012. The probe says 41.980.":["check-1","The seat came out three hundredths of a millimetre too small. To see a mistake that size, we have to fall a long way down."],
  "Outside 54.032, too big. Inside too small. The cutter is smaller than it says.":["check-2","Too big on the outside, too small on the inside. Only one thing explains both. The cutter has worn, and it is smaller than the machine believes."],
  "The cutter wears a little with every part.":["check-3","The cutter wears a little with every part it makes. So the machine measures each one, and moves the cutter before the next."],
 },
 night:{
  "Everyone has gone home.":["night-1","Everyone has gone home. From here on, anything that goes wrong has to be noticed, and put right, by the machine itself. Try to stop it."],
  "The other mills take its share.":["night-3","The spoiled part is set aside, and made again on another mill. The other two take over the work. Nobody is woken up."],
  "Three things still need a person.":["night-2","It won't fix everything. A machine that knows when to stop and call somebody is worth more than one that guesses."],
 },
 turn:{
  "Turning. About 970 kilowatts.":["turn-1","There it goes. A few hundred grams of metal, and a whole turbine turns again."],
  "Same crew, same climb, same weather. Only the wait for the part changed.":["turn-2","The same crew, the same climb, the same weather. The only thing that changed is how long they waited for the part."],
 },
 doors:{
  "What you just saw is a simulation. How could it start?":["doors-4","Everything you have just seen is a simulation. So how could it really start?"],
  "Three ways to start.":["doors-1","There are three ways to start. Sell the thinking, sell the machine, or sell the finished part."],
  "The first two each prove one thing the factory needs.":["doors-2","The first two each prove one thing the factory needs. A plan people trust, and a night with nobody there. Neither is proven yet."],
  "We haven't chosen. That is the founding team's first job.":["doors-3","We haven't chosen. That is the founding team's first job."],
 },
 software:{
  "You are the machinist. Is this plan safe to cut?":["software-1","You are the machinist. Our software wrote this plan. Would you let it cut?"],
  "The jaws squash the wall. Let go, and the bore springs oval.":["software-2","The jaws squash the thin wall. The hole is cut round, but let go, and it springs oval."],
  "Your reason is saved. The next thin part arrives already held from inside.":["software-3","Your reason is saved, so the next thin part arrives already held from the inside. The plan learned that from you."],
 },
 cells:{
  "Their building. Our cell. Where does it fit?":["cells-1","This is a customer's building, and it is already busy. Our cell needs fourteen metres by seven, power close by, and a clear way to the fire exit."],
  "8 calls for help. None of them was the robot arm.":["cells-2","In our simulated month, somebody had to drive in eight times. Never for the robot arm. It was chips, and broken cutters. The dull things."],
  "From 8 calls to 2.":["cells-3","By our estimate, three dull fixes turn eight calls into two. Then one person can look after thirteen cells, instead of three."],
  "A month of nights with two calls. That is what the factory needs.":["cells-4","A month of nights, and only two calls. Our own factory would need exactly that."],
 },
 hall:{
  "100 new designs a week. Where do they wait?":["hall-1","Now the whole factory is ours. Every new design needs one slow first part, watched by a person, before the rest can be made. That is where a hundred designs wait."],
  "A second first-part mill. Now the pile shrinks.":["hall-2","A second cell did nothing. A second mill for first parts, and the pile starts to shrink. The limit was never where the big machines are."],
  "The first test: 50 orders, 45 on the promised day.":["hall-3","So the first test is small. Fifty orders, on rented mills, and forty-five of them out on the day we promised. It would show that our dates can be trusted. Not that the factory pays."],
 },
 near:{
  "Now say shops like this stood all over the world.":["near-1","Now imagine a shop like this within reach of almost everyone. A proven part is really a recipe, and a recipe travels faster than a box."],
  "The plane was never the slow part.":["near-2","The plane was never the slow part. Making it was. With a proven recipe you send a file, and the part is cut near the place that needs it."],
  "First: is there a spare on a shelf nearby?":["near-3","Ask this first. Is there a spare on a shelf nearby? If there is, buy that one. You don't need us."],
  "So the shop has to be there already.":["near-4","This is the South Pole. No plane lands there until November. So the shop has to be there already."],
 },
 copy:{
  "Amber: somebody has to be paid for it.":["copy-1","The amber pieces are the honest part. Bearings, motors, chips and glass. We would have to buy those, and they are more than half the cost."],
  "Cutting a copy takes 11 days. Its crate takes half a year.":["copy-2","By our estimate, a cell could cut its share of a copy in eleven days. Then it waits about half a year for the parts we have to buy."],
  "Then a hall near each place that needs one.":["copy-3","None of these halls exist. This is the idea. Work made close to the people who need it."],
 },
 moon:{
  "Nobody on Earth is fast enough. Let the mill decide.":["moon-1","The news takes more than a second to reach you, and your answer takes another to get back. By then the cut is ruined. So the mill has to decide for itself."],
  "Same loop. Different machine. Nobody had to be fast.":["moon-2","The same loop that made the turbine part. Feel it, measure it, put it right, carry on. It works even where nobody can go."],
  "None of this exists yet.":["moon-3","None of this exists yet. We think it can be built, and we think it starts small. One mount that nobody can get, and three people who want to make it."],
 }
};
export const shape=line=>line.replace(/\d+(?:[.,]\d+)*/g,'#');
const known=Object.fromEntries(Object.entries(voice).map(([id,lines])=>[id,new Map(Object.entries(lines).map(([line,v])=>[shape(line),v]))]));
export const spoken=(id,line)=>known[id]?.get(shape(line));
