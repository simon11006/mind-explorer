import { createDemoAiHandler } from '../../server/demo-ai-handler.js';

export default createDemoAiHandler();
export const config = {
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 60 },
};
