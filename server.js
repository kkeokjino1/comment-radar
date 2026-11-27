require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.use('/api/comments', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: '요청이 너무 많습니다. 15분 후 다시 시도해 주세요.' }
}));
app.get('/health', (_req, res) => res.json({ ok: true, service: 'comment-radar' }));
app.get('/api/status', (_req, res) => res.json({ configured: Boolean(YOUTUBE_API_KEY) }));

function validVideoId(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id); }
app.post('/api/comments', async (req, res) => {
  if (!YOUTUBE_API_KEY) return res.status(503).json({ error: '서버 관리자가 YouTube API 키를 아직 설정하지 않았습니다.' });
  const videoId = req.body && req.body.videoId;
  const requestedLimit = Number(req.body && req.body.limit);
  const limit = [100, 500].includes(requestedLimit) ? requestedLimit : 100;
  if (!validVideoId(videoId)) return res.status(400).json({ error: '유효한 YouTube 영상 ID가 아닙니다.' });
  try {
    const comments = [];
    let pageToken = '';
    while (comments.length < limit) {
      const params = new URLSearchParams({ part: 'snippet', videoId, maxResults: String(Math.min(100, limit - comments.length)), key: YOUTUBE_API_KEY, order: 'time' });
      if (pageToken) params.set('pageToken', pageToken);
      const response = await fetch(`https://youtube.googleapis.com/youtube/v3/commentThreads?${params}`);
      const payload = await response.json();
      if (!response.ok) {
        const message = payload?.error?.message || `YouTube API error (${response.status})`;
        const status = response.status === 403 ? 502 : response.status;
        return res.status(status).json({ error: `YouTube 댓글 수집 실패: ${message}` });
      }
      for (const item of payload.items || []) {
        const snippet = item.snippet?.topLevelComment?.snippet;
        if (!snippet) continue;
        comments.push({
          text: snippet.textDisplay || snippet.textOriginal || '',
          publishedAt: snippet.publishedAt || '',
          author: snippet.authorDisplayName || '익명',
          channelId: snippet.authorChannelId?.value || '',
          commentId: item.id || ''
        });
      }
      pageToken = payload.nextPageToken || '';
      if (!pageToken || !(payload.items || []).length) break;
    }
    res.json({ videoId, comments, count: comments.length, capped: comments.length >= limit });
  } catch (_err) {
    res.status(502).json({ error: '서버에서 댓글을 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.' });
  }
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Comment Radar listening on ${PORT}`));
