import { Router, Request, Response } from 'express';
import multer from 'multer';
import { upsertSourcemap } from '../db/queries';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

router.post('/', upload.single('file'), (req: Request, res: Response) => {
  try {
    const { appId, version, filename } = req.body;

    if (!appId || !version || !filename) {
      res.status(400).json({ error: 'Missing required fields: appId, version, filename' });
      return;
    }

    let sourcemapContent: string;

    if (req.file) {
      sourcemapContent = req.file.buffer.toString('utf-8');
    } else if (req.body.sourcemap) {
      sourcemapContent = req.body.sourcemap;
    } else {
      res.status(400).json({ error: 'Missing sourcemap file or content' });
      return;
    }

    // Validate that it's valid JSON
    try {
      JSON.parse(sourcemapContent);
    } catch {
      res.status(400).json({ error: 'Invalid sourcemap: not valid JSON' });
      return;
    }

    upsertSourcemap({
      app_id: appId,
      version,
      filename,
      sourcemap: sourcemapContent,
    });

    res.json({ ok: true, message: `Sourcemap uploaded for ${filename}@${version}` });
  } catch (error) {
    console.error('[Sourcemap] Upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as sourcemapRouter };
