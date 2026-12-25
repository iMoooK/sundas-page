import assert from 'node:assert/strict';
import test from 'node:test';
import { highlightCode, highlightLine, inferLanguage } from '../src/lib/highlight.mjs';
import { softBreak, splitWords } from '../src/lib/typography.mjs';

const decode = html => html
  .replace(/<[^>]+>/g, '')
  .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

test('syntax highlighting adds spans without changing or executing code text', () => {
  const samples = [
    ['{"model":"seedance-2-5-second-line-l","seconds":5,"ok":true}', 'json'],
    ['const result = await fetch(url, { method: "POST" });\n// keep this', 'javascript'],
    ['import json\nprint(json.dumps({"a": 1}))', 'python'],
    ['curl --fail-with-body "https://api.eveapis.com/v1/videos" \\\n  -H "Authorization: Bearer $EVA_API_KEY"', 'shell'],
    ['<script>alert(1)</script>', 'json'],
  ];
  for (const [source, language] of samples) {
    const html = highlightCode(source, language);
    assert.equal(decode(html).replaceAll('&lt;', '<'), source);
    assert(!/<script/i.test(html), 'highlighted HTML must escape raw script tags');
  }
  assert.match(highlightLine('{"model":"x"}', 'json'), /tok-key/);
  assert.equal(highlightCode('<b>plain</b>', 'plain'), '&lt;b&gt;plain&lt;/b&gt;');
});

test('language inference reads terminal labels used by the guides', () => {
  assert.equal(inferLanguage('request.py', ''), 'python');
  assert.equal(inferLanguage('Node.js · poll.mjs', ''), 'javascript');
  assert.equal(inferLanguage('cURL', ''), 'shell');
  assert.equal(inferLanguage('完成响应示意', '{\n  "id": "task_example"\n}'), 'json');
});

test('CJK headline tokens keep words, particles and punctuation together', () => {
  const zh = splitWords('为下一帧找到合适的模型。', 'zh-cn');
  assert.deepEqual(zh.map(token => token.text), ['为', '下', '一帧', '找到', '合适的', '模型。']);
  assert.equal(zh.map(token => token.text).join(''), '为下一帧找到合适的模型。');
  const ja = splitWords('次の一枚に、最適なモデルを。', 'ja');
  assert.deepEqual(ja.map(token => token.text), ['次の', '一枚に、', '最適な', 'モデルを。']);
  assert.equal(ja.map(token => token.text).join(''), '次の一枚に、最適なモデルを。');
  const fr = splitWords('Le bon modèle pour votre prochaine image.', 'fr');
  assert.equal(fr.map(token => token.text).join(''), 'Le bon modèle pour votre prochaine image.');
});

test('soft breaks mark CJK punctuation but never split grouped numbers', () => {
  const title = 'Seedance 2.5 API Python 接入：提交、轮询和下载视频';
  const marked = softBreak(title);
  assert(marked.includes('接入：\u200b提交、\u200b轮询和下载视频'));
  assert.equal(marked.replaceAll('\u200b', ''), title);
  assert.equal(softBreak('How much do 1,000 product images cost?'), 'How much do 1,000 product images cost?');
  assert(!softBreak('How much do 1,000 product images cost?').includes('\u200b'));
});
