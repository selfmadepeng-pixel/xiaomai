import { S3Storage } from 'coze-coding-dev-sdk';

/**
 * 私有对象存储（PRD 4.9：对象存储私有化、链接短时有效）
 * 录音只持久化对象 key，访问时通过 generatePresignedUrl 动态生成短期 URL。
 */
let instance: S3Storage | null = null;

export function getStorage(): S3Storage {
  if (!instance) {
    instance = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME,
      region: 'cn-beijing',
    });
  }
  return instance;
}

/** 录音回放签名 URL 有效期：1 小时 */
export const SIGNED_URL_TTL_SEC = 3600;
