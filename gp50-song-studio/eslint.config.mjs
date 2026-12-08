import js from '@eslint/js';
import babel from '@babel/eslint-parser';
export default [{ignores:['dist/**','.server/**','node_modules/**','vendor/**','evidence/**']},{files:['src/**/*.{ts,tsx}','server/**/*.ts','api/**/*.{ts,mjs}','tests/**/*.ts','scripts/**/*.{mjs,ts}'],languageOptions:{parser:babel,parserOptions:{requireConfigFile:false,babelOptions:{babelrc:false,configFile:false,parserOpts:{plugins:['typescript','jsx']}}}},rules:{...js.configs.recommended.rules,'no-undef':'off','no-unused-vars':'off','no-redeclare':'off','preserve-caught-error':'off','no-empty':['error',{allowEmptyCatch:true}],'no-eval':'error','no-new-func':'error'}}];

