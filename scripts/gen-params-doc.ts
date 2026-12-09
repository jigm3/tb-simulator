/** Regenerates docs/PARAMETERS.md from src/model/params.ts. Usage: npm run docs:params */
import { writeFileSync } from 'node:fs'
import { buildParametersMarkdown } from '../src/model/paramsDoc.ts'

writeFileSync('docs/PARAMETERS.md', buildParametersMarkdown())
console.log('wrote docs/PARAMETERS.md')
