// 공용 테스트 버킷의 임시 키를 만든다. 원본 키로 서명만 하고 원본 키는 결과 파일에 넣지 않는다.
//   R2_ACCESS_KEY_ID=… R2_SECRET_ACCESS_KEY=… SHARED_BUCKET_URL=https://<계정>.r2.cloudflarestorage.com/<버킷>/<파일> node shared-bucket.mjs <결과 파일>
// 형식은 Cloudflare R2의 임시 자격 증명(로컬 서명)을 따른다: https://developers.cloudflare.com/r2/api/s3/temporary-credentials/
import { createHash, createHmac } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const LIFETIME_DAYS = 3;

const { R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secret, SHARED_BUCKET_URL: url } = process.env;
const [output] = process.argv.slice(2);

if (!output) {
  console.error('usage: node shared-bucket.mjs <output file>');
  process.exit(2);
}

if (!accessKeyId || !secret || !url) {
  console.log('shared bucket: not configured, so the page will not offer it');
  process.exit(0);
}

const { host, pathname } = new URL(url);
const [bucket, ...rest] = pathname.slice(1).split('/').map(decodeURIComponent);
const object = rest.join('/');

if (!bucket || !object) {
  console.error('shared bucket: SHARED_BUCKET_URL needs a bucket and a file name');
  process.exit(2);
}

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const issued = Math.floor(Date.now() / 1000);
const expires = issued + LIFETIME_DAYS * 24 * 60 * 60;

// 이 파일 하나의 읽기와 쓰기만 허용한다. 삭제와 목록 조회는 들어 있지 않다.
const claims = {
  bucket,
  actions: ['GetObject', 'PutObject'],
  paths: { objectPaths: [object] },
  sub: host.split('.')[0],
  iss: accessKeyId,
  aud: host,
  iat: issued,
  exp: expires,
};

const unsigned = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}`;
const token = `${unsigned}.${createHmac('sha256', secret).update(unsigned).digest('base64url')}`;

writeFileSync(
  output,
  `${JSON.stringify({
    url,
    region: 'auto',
    accessKeyId,
    secretAccessKey: createHash('sha256').update(token).digest('hex'),
    sessionToken: Buffer.from(`jwt/${token}`).toString('base64'),
    expires: new Date(expires * 1000).toISOString(),
  })}\n`,
);

console.log(`shared bucket: issued a key for one file, valid until ${new Date(expires * 1000).toISOString()}`);
