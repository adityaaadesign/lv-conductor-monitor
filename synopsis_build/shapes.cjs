const fs=require('fs');const x=fs.readFileSync(process.env.TEMP+'/ptpl/ppt/slides/slide1.xml','utf8');
console.log(x.slice(0,1500));
const sps=x.match(/<p:(sp|pic|graphicFrame|grpSp|cxnSp)[ >][\s\S]*?<\/p:\1>/g)||[];
console.log('top-level-ish matches',sps.length);
for(const s of sps){const nm=(s.match(/<p:cNvPr id="(\d+)" name="([^"]*)"/)||[]);const off=s.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>/);const ext=s.match(/<a:ext cx="(\d+)" cy="(\d+)"\/>/);const t=(s.match(/<a:t>([^<]*)<\/a:t>/g)||[]).map(v=>v.replace(/<\/?a:t>/g,'')).join(' | ');
console.log(nm[1],nm[2],off?[off[1],off[2]].map(v=>Math.round(v/360000)):'',ext?[ext[1],ext[2]].map(v=>Math.round(v/360000)):'',t.slice(0,200));}
