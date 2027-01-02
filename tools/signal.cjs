const fs=require('node:fs'),{Compiler}=require('inkjs/compiler/Compiler');
const ink=new Compiler(fs.readFileSync(__dirname+'/signal.ink','utf8')).Compile();
fs.writeFileSync(__dirname+'/../signal181.js','window.SIGNAL181='+ink.ToJson()+';\n');
