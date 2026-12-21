import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { bootstrapRosterAndSeed, initPersistence } from '@/lib/persistence/bootstrap';
import { ensureSeed } from '@/lib/store';

const dev = process.env.COZE_PROJECT_ENV !== 'PROD';
const hostname = process.env.HOSTNAME || 'localhost';
const port = parseInt(process.env.PORT || '5000', 10);

// Create Next.js app
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(async () => {
  // listen 前：建表 + DB 全量加载回内存（数据长期化）。
  // 若 DB 不可用（如 PGDATABASE_URL 未注入），降级为纯内存模式并保证服务可用。
  let persisted = true;
  try {
    await initPersistence();
  } catch (e) {
    persisted = false;
    console.error('[persistence] 初始化失败，降级为进程内存储（数据不长期化）:', e);
    ensureSeed();
  }

  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('Internal server error');
    }
  });
  server.once('error', err => {
    console.error(err);
    process.exit(1);
  });
  server.listen(port, () => {
    console.log(
      `> Server listening at http://${hostname}:${port} as ${
        dev ? 'development' : process.env.COZE_PROJECT_ENV
      }`,
    );
    // listen 后后台：名册账号补齐（任何环境自动建号）+ 首启动种子入库
    if (persisted) void bootstrapRosterAndSeed();
  });
});
