// SPDX-License-Identifier: GPL-3.0-only
import {createVercelApi} from './vercel-runtime.ts';
const handler=createVercelApi(process.env);
export default {fetch:(request:Request)=>handler(request)};
