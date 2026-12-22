// The journey, in order. Each scene is its own file, loaded when it is near.
// seat says who owns the hard part: robots, machining or software.
export const scenes=[
 {id:'ridge',name:'It stopped',act:'Stopped',load:()=>import('./ridge.js')},
 {id:'weeks',name:'Three weeks',act:'Stopped',load:()=>import('./weeks.js')},
 {id:'read',name:'Read it',act:'One good part',load:()=>import('./read.js')},
 {id:'hold',name:'Hold it',act:'One good part',load:()=>import('./hold.js')},
 {id:'cut',name:'Cut it',act:'One good part',load:()=>import('./cut.js')},
 {id:'check',name:'Check it',act:'One good part',load:()=>import('./check.js')},
 {id:'night',name:'The night',act:'Twenty good parts',load:()=>import('./night.js')},
 {id:'turn',name:'Turning again',act:'Twenty good parts',load:()=>import('./turn.js')},
 {id:'doors',name:'Where to start',act:'Where to start',load:()=>import('./doors.js')},
 {id:'software',name:'Sell the thinking',act:'Where to start',door:1,load:()=>import('./software.js')},
 {id:'cells',name:'Sell the machine',act:'Where to start',door:2,load:()=>import('./cells.js')},
 {id:'hall',name:'Sell the part',act:'Where to start',door:3,load:()=>import('./hall.js')},
 {id:'near',name:'Make it near',act:'What it becomes',load:()=>import('./near.js')},
 {id:'copy',name:'A factory that makes factories',act:'What it becomes',load:()=>import('./copy.js')},
 {id:'moon',name:'Where nothing can be delivered',act:'What it becomes',load:()=>import('./moon.js')}
];
