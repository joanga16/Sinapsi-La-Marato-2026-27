const assert=require('node:assert/strict')
const dom={},document={getElementById(id){return dom[id]??={value:'Demo',open:false,close(){this.open=false},showModal(){this.open=true}}}},scrollTo=()=>{},localStorage={getItem(){},setItem(){}}
function verify(){
 for(let n of [root,modal,dom.head])if(n.innerHTML)for(let [_,code] of n.innerHTML.matchAll(/on(?:click|change)="([^"]*)"/g))new Function(code)
}
