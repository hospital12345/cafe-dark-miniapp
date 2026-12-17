import proxy from '../lib/proxy.js';

export const config = { api: { bodyParser: false } };

export default function handler(req, res) {
  return proxy(req, res);
}
