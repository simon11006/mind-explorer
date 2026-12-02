import { createDemoAiHandler } from './demo-ai-handler.js';

// npm run dev에서도 배포와 같은 함수를 사용한다.
export function demoAiDevPlugin() {
  return {
    name: 'demo-live-ai',
    configureServer(server) {
      const handle = createDemoAiHandler();
      server.middlewares.use('/.netlify/functions/demo-ai', async (req, res) => {
        try {
          const chunks = [];
          let bytes = 0;
          for await (const chunk of req) {
            bytes += chunk.length;
            if (bytes > 5 * 1024 * 1024) {
              res.writeHead(413, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: { message: '그림 파일이 너무 큽니다.' } }));
              return;
            }
            chunks.push(chunk);
          }
          const method = req.method || 'GET';
          const request = new Request(`http://${req.headers.host}/.netlify/functions/demo-ai`, {
            method, headers: req.headers,
            ...(['GET', 'HEAD'].includes(method) ? {} : { body: Buffer.concat(chunks) }),
          });
          const response = await handle(request);
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (_) {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: { message: '체험 AI 연결에 실패했습니다.' } }));
        }
      });
    },
  };
}
