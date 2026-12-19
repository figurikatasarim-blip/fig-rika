const sharp=require("sharp"),fs=require("fs");
async function slice(name,cols,rows,base=-1) {
 if(!fs.existsSync('work/'+name+'.b64'))return;
 const file=Buffer.from(fs.readFileSync('work/'+name+'.b64','utf8'),'base64'),meta=await sharp(file).metadata();
 console.log(name,meta.width,meta.height);
 let w=Math.floor(meta.width/cols),h=Math.floor(meta.height/rows),pad=cols>1?3:2;
 for(let i=0;i<rows*cols;i++){
 let left=(i%cols)*w+pad,top=Math.floor(i/cols)*h+pad;
 await sharp(file).extract({left,top,width:w-2*pad,height:h-2*pad}).webp({quality:89}).toFile('public/'+(base<0?name+i:'p'+(base+i))+'.webp')
 }}
(async()=>{await slice('hero',1,1);await slice('tiles',3,2,0);await slice('products',3,3,6);await slice('slides',1,2);await slice('more',3,3,15)})();
const icons=require('lucide'),set={};
for(const key of 'Upload CloudUpload Box Boxes Printer Search UserRound UserRoundCheck ShoppingBag ShoppingCart Heart ChevronDown ChevronLeft ChevronRight X Menu Phone MapPin MessageCircle Camera ImagePlus Layers Layers3 Paintbrush Palette Sparkles ScanFace LogOut LogIn Package PackageCheck Check Minus Plus Trash2 RotateCcw Move3D Scaling Expand Minimize ZoomIn ZoomOut SlidersHorizontal FileBox ShieldCheck Tags PencilRuler Ruler CircleHelp Lock Clock3 Store Download CheckCheck Info Send Images House CircleCheck CircleAlert LoaderCircle Gift Settings2 BadgePercent ShoppingBasket Wrench Sun BookOpen Headphones Compass Cuboid ClipboardList Mail CornerDownRight Eye FolderOpen Bookmark Star Tag Filter ListFilter RefreshCw Files MousePointer2 Grid2X2 LayoutGrid FileUp CircleUserRound BookMarked Brush Move Orbit Fullscreen User FileText Copy Link2 Ban ExternalLink BadgeCheck Truck TicketPercent Save Inbox PackageOpen CalendarDays'.split(' ')){
 if(!icons[key]){console.log('missing icon',key);continue}
 set[key]=icons[key].map(([t,o])=>'<'+t+' '+Object.entries(o).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
}
fs.writeFileSync('src/icons.js','const icons='+JSON.stringify(set)+';');