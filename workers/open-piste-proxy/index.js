import { handle } from './handler.js';

// Cache each upstream record at Cloudflare's edge for 5 minutes, so open-piste
// sees a handful of requests per location however many people use the app.
const fetchInit = { cf: { cacheTtl: 300, cacheEverything: true } };

export default {
  fetch: (request) => handle(request, { fetch, fetchInit }),
};
