const sax=require('sax'),zip=require('jszip'),assert=require('node:assert/strict');
class Reader{
 parseFromString(xml){
 const parser=sax.parser(true,{xmlns:true}), stack=[];
 let root;
 parser.onopentag=el=>{
  const node={localName:el.local,children:[],hasAttribute:k=>!!el.attributes[k],getAttribute:k=>el.attributes[k]?.value,getElementsByTagNameNS:function(ns,k){return this.children.flatMap(child=>[...(child.localName===k?[child]:[]),...child.getElementsByTagNameNS(ns,k)])}};
  if(stack.length)stack.at(-1).children.push(node);else root=node;
  stack.push(node)
 };
 parser.onclosetag=()=>stack.pop();parser.write(xml).close();return {documentElement:root,getElementsByTagNameNS:root.getElementsByTagNameNS.bind(root)}
 }
}
global.DOMParser=Reader;
(async()=>{
 const {parseModel}=await import('../public/parser.js');
 const example=new zip();
 example.file('3D/3dmodel.model','<?xml version="1.0"?><model unit="centimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><object id="1"><mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="2" y="0" z="0"/><vertex x="0" y="3" z="4"/></vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object><object id="2"><components><component objectid="1" transform="2 0 0 0 1 0 0 0 1 12 5 0"/></components></object></resources><build><item objectid="2"/></build></model>');
 for(const compression of ['DEFLATE','STORE']){
 const data=await example.generateAsync({type:'arraybuffer',compression});
 const m=await parseModel(data,'3mf');assert.deepEqual(m.size,[40,30,40]);console.log('3MF',compression,m.size)
 }
})();