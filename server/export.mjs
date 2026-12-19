import {publication} from './public.ts'
import {writeFileSync} from 'node:fs'
writeFileSync('dist/snapshot.json',JSON.stringify(publication()))
