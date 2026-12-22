// Engineering annotations are placed in mill coordinates. The exploded view is illustrative.
export const systems=[
 ['Robot arm','The wrist changes orientation as the shoulder and elbow reach into the enclosure. The gripper has to hold the raw blank and the machined part without damaging either.','Watch the jaws open after the blank seats.',[-1.05,1.06,2.14],[-2.55,1.06,2.68]],
 ['Spindle bridge','The cutting tool travels on the bridge above the workpiece. The programmed path depends on the tool, its offsets and the approved revision.','A different tool can make an identical program unsafe to reuse.',[-.24,2.47,.23],[-.24,3.57,.60]],
 ['Workholding','The vise locates the blank relative to the cutter. The reference surfaces define where the program expects zero.','A free machine with the wrong fixture cannot take this order.',[-.24,1.25,.23],[-.24,1.80,1.15]],
 ['Drive cabinet','Servo drives control the axes. Machine and controller configurations form part of the validated setup.','After a change, identify which retained approvals require a new check.',[1.32,1.6,-.25],[2.32,2.24,-.25]],
 ['Infeed and return','Separate lanes stage untouched blanks and return finished pieces. Indexing a tray exposes the next pickup point.','Preserve the material lot and order identity at every handoff.',[.915,.93,2.4],[2.52,.93,2.94]],
 ['Tool magazine','A fixed rack keeps cutting tools available for the spindle. Tool life and offsets belong with the work record.','The cutaway reveals space behind the enclosure.',[-.24,2.33,-1.34],[-1.90,2.99,-.70]]]
export const district=[[-8,2.45,1.6],[0,2.45,-4],[8.6,2.45,1],[1.3,2,6.8]]
export const sites=[
 ['Factory 01',140,0,90,0],['Factory 02',30,35,110,65],['Factory 03',0,35,35,105]]
export function destination(config){
 const records=sites.map(([name,wait,setup,travel,extra],i)=>{
 let active=i<config.active, permitted=i!==2||config.approved,down=config.outage&&i===0
 let ready=356+wait+setup,arrive=ready+travel
 return {name,i,active,permitted,down,wait,setup,travel,extra,ready,arrive,margin:config.promise-arrive,valid:active&&permitted&&!down}
 })
 const options=records.filter(r=>r.valid).sort((a,b)=>(a.arrive>config.promise)-(b.arrive>config.promise)||(a.arrive>config.promise?a.arrive-b.arrive:a.extra-b.extra))
 return {records,best:options[0]}
}
// Shot list in world coordinates. Each move follows a very short dolly or arc.
export const film=[
 ['atlas',7,'A network of factories','A customer needs twelve camera adapters. Which site can make them and deliver on time?',[13,21,35],[7,19,32],[0,0,0]],
 ['map',8,'One standardized plant','Each site combines modular machining cells with shared stock, inspection and dispatch.',[15,18,34],[5,16,30],[0,.8,-.6]],
 ['lab',8,'One controlled revision','The machined plate holds the optics. Catalog screws attach it to the base.',[6,5.8,8],[-1.4,6,9],[0,2.72,0]],
 ['stores',6,'Know the material','The heat number connects every blank to its aluminum certificate.',[-9,3.75,2.5],[-9.8,2.2,1],[-13,1.85,-5.4]],
 ['prep',6,'Stage the blanks','Prepare twelve pieces and keep spare stock available.',[-7.1,3.4,10.9],[-9.6,2.4,10.1],[-11.3,1.18,4.65]],
 ['assembly',9,'Inside the cell','The robot, fixture, program and measurement plan must work together.',[7.3,6.8,14],[-2,6.25,15],[0,2.55,.04]],
 ['m2',7,'Load the fixture','The arm seats a blank, releases the jaws and clears the enclosure.',[-1.55,2.4,.69],[-1.9,1.9,.13],[-3.13,1.43,-3.72]],
 ['m2',6,'Cut the adapter','Each cycle occupies the mill for an assumed 18 minutes.',[-2.56,1.67,-4.99],[-2.81,1.775,-4.94],[-3.04,1.36,-5.32]],
 ['printer',7,'Print the tooling','A separate polymer cell builds custom inserts. The metal adapter stays on the mill.',[15.7,3.15,.45],[13.18,2.16,-.84],[13,1.37,-5.02]],
 ['finish',6,'Clear the chips','Brush, rinse and dry before dimensional inspection.',[-7.7,3.9,11.4],[-2.4,3.2,11.3],[-4,1.21,4.58]],
 ['qa',7,'Hold until verified','A shared probe checks selected features. The inspection record travels with the order.',[5.4,3.1,9.2],[3.6,2.11,7.27],[2.8,1.3,4.78]],
 ['dock',6,'Meet the pickup','The package is ready at 13:56. The carrier leaves at 15:00.',[14.5,3.86,12.46],[11.8,2.9,11],[10.6,1.14,4.58]],
 ['map',8,'Reserve a complete route','Four mills can start four lots. With one inspector, only three make this pickup.',[-8,12,25],[-12.5,21,34],[0,.65,-.28]],
 ['atlas',7,'Scale the approved network','Add a site when its qualified routes and delivery times justify the investment.',[-7,16,27],[10,22,38],[0,.15,0]]
]
