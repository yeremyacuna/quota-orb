const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
test('generator and packaged logo helper render the same eight provider drawings',()=>{
 let output;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../tools/generate-provider-logos.js'),'utf8'),{__dirname:path.join(__dirname,'../tools'),require:(id)=>id==='node:fs'?{writeFileSync:(_file,text)=>output=text}:require(id)});
 const generated={window:{}},runtime={window:{}};
 vm.runInNewContext(output,generated);
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/shared/logos.js'),'utf8'),runtime);
 for(const id of ['codex','claude','antigravity','grok','openrouter','opencode','deepseek','mistral']) {
  const icon=generated.window.QuotaLogos.svg(id,id);
  assert.equal(icon,runtime.window.QuotaLogos.svg(id,id));
  assert.ok(icon.includes('<path'),id);
 }
});
