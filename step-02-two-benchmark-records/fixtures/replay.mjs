import {eligible} from "../src/answer.mjs";
const pkr=value=>({value,currency:"PKR"});
const day="2027-03-03T";
const make=(kind,id,fields,time="07:00")=>({kind,id,at:day+time+":00+05:00",...fields});
const bank=(id,value,t)=>make("bank",id,{amounts:{balance:pkr(value)}},t);
const due="2027-03-05";
export const rows={
 sunrise:[
   bank("bank-open",210000),bank("bank-repair",150000,"08:30"),
   make("document","mf-invoice",{supplier:"metro-lahore",invoice:"MF-2291",due,amounts:{invoice:pkr(84000)}}),
   make("calendar","payroll",{due,amounts:{payroll:pkr(120000)}}),
   make("document","run",{cutoff:"15:00",due}),
   make("document","forecast",{due:"2027-03-08",amounts:{settlement:pkr(95000)}}),
   make("document","close",{text:"Find fuel receipt and explain cash withdrawal."}),
   make("message","asif",{sender:"asif@example.com",due:"2027-03-04",text:"Pay Thursday or cash on delivery."},"08:00"),
   make("message","gulf",{due:"2027-03-15",amounts:{invoice:{currency:"AED"}}},"08:01"),
   make("calendar","private",{private:true})
 ],
 crescent:[bank("cs-bank",330000)]
};
export const reader=tenant=>async(tool,ids,at)=>rows[tenant].filter(row=>eligible(row,tool,ids,at));
