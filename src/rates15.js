// What a part costs, and what we would charge. Every price in the app uses these
// rates, so the same part never has two prices for no reason.
//
// Assumptions for a small shop with five-axis mills. Planning, set-up and the
// share of the cut that someone attends are the hours FORGE sets out to remove.
export const shopCost={plan:4,planRate:75,setup:1.5,rate:80,labor:40,attended:.5,cut:40,material:8};
export const forgeCost={...shopCost,plan:.4,setup:.25,attended:.1};
export function costPerPart(qty,c){
 const machine=c.cut/60*c.rate,labor=c.cut/60*c.labor*c.attended;
 return (c.plan*c.planRate+c.setup*(c.rate+c.labor))/qty+machine+labor+c.material
}
// What a shop adds to its own cost to reach a price.
export const markup=1.45;
