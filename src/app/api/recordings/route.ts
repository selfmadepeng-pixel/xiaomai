import { NextRequest, NextResponse } from 'next/server';
import {
  createRecording,
  getActiveConsent,
  listRecordings,
  visibleToStudent,
} from '@/lib/store';
import { getStorage } from '@/lib/storage';
import { getExerciseById } from '@/lib/data/exercises';
import { getScript } from '@/lib/data/scripts';
import { resolveUser } from '@/lib/auth/server-auth';

const MAX_SIZE_BYTES = 8 * 1024 * 1024; // 约 4 分钟 16kHz WAV
const ALLOWED_MIME = ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/mpeg', 'audio/mp3', 'audio/webm', 'audio/ogg'];
/** 技能练习录音最长 90 秒（PRD 4.8）；播音范本/自主上传最长 4 分钟 */
const MAX_DURATION = { exercise: 95, script: 245, upload: 245 } as const;
const MAX_REFERENCE_TEXT = 1000;

/**
 * POST /api/recordings — 上传音频（FormData: audio/exerciseId?/scriptId?/source?/referenceText?/sessionId?/durationSec）
 * - source=practice（默认）：练习流程内录音，exerciseId（技能练习）与 scriptId（播音范本）二选一；
 * - source=upload：学生自主上传音频直接分析，exerciseId/scriptId 省略，可附 referenceText 做吐字比对。
 * PRD 4.8：上传前必须已获得录音授权；只存私有对象 key，默认 30 天过期。
 */
export async function POST(request: NextRequest) {
  if (!getActiveConsent()) {
    return NextResponse.json(
      { error: '请先完成录音授权', code: 'CONSENT_REQUIRED' },
      { status: 403 },
    );
  }
  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: '请上传音频文件' }, { status: 400 });
  }
  const file = form.get('audio');
  const source = form.get('source') === 'upload' ? ('upload' as const) : ('practice' as const);
  const exerciseIdRaw = form.get('exerciseId');
  const exerciseId = typeof exerciseIdRaw === 'string' && exerciseIdRaw ? exerciseIdRaw : undefined;
  const scriptIdRaw = form.get('scriptId');
  const scriptId = typeof scriptIdRaw === 'string' && scriptIdRaw ? scriptIdRaw : undefined;

  if (!(file instanceof File)) {
    return NextResponse.json({ error: '请上传音频文件' }, { status: 400 });
  }
  if (source === 'practice' && !exerciseId && !scriptId) {
    return NextResponse.json({ error: '请上传音频并指定练习或播音范本' }, { status: 400 });
  }
  if (exerciseId && scriptId) {
    return NextResponse.json({ error: '练习与播音范本只能二选一' }, { status: 400 });
  }
  if (exerciseId && !getExerciseById(exerciseId)) {
    return NextResponse.json({ error: '练习不存在' }, { status: 404 });
  }
  if (scriptId && getScript(scriptId)?.status !== 'published') {
    return NextResponse.json({ error: '播音范本不存在或已下线' }, { status: 404 });
  }
  if (file.size === 0 || file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: '音频大小超出限制（最大 8MB）' }, { status: 400 });
  }
  const mime = file.type || 'audio/wav';
  if (!ALLOWED_MIME.includes(mime)) {
    return NextResponse.json({ error: '不支持的音频格式' }, { status: 400 });
  }

  const durationSec = Number(form.get('durationSec')) || 0;
  if (durationSec < 2) {
    return NextResponse.json({ error: '音频太短了，至少 2 秒以上才能分析' }, { status: 400 });
  }
  const durationKind = source === 'upload' ? 'upload' : scriptId ? 'script' : 'exercise';
  const maxDuration = MAX_DURATION[durationKind];
  if (durationSec > maxDuration) {
    return NextResponse.json(
      {
        error:
          durationKind === 'upload'
            ? '上传音频最长支持 4 分钟'
            : durationKind === 'script'
              ? '范本朗读最长支持 4 分钟'
              : '练习录音最长 90 秒',
      },
      { status: 400 },
    );
  }

  const referenceTextRaw = form.get('referenceText');
  const referenceText =
    typeof referenceTextRaw === 'string' && referenceTextRaw.trim()
      ? referenceTextRaw.trim().slice(0, MAX_REFERENCE_TEXT)
      : undefined;
  const sessionId = form.get('sessionId');
  const ext = mime.includes('mpeg') || mime.includes('mp3') ? 'mp3' : mime.includes('webm') ? 'webm' : 'wav';
  const folder =
    source === 'upload'
      ? 'uploaded-audio'
      : scriptId
        ? `practice-recordings/scripts/${scriptId}`
        : `practice-recordings/${exerciseId}`;

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const objectKey = await getStorage().uploadFile({
      fileContent: buffer,
      fileName: `${folder}/recording.${ext}`,
      contentType: mime,
    });
    // 登录用户归属（可选）：教师端个人画像按 userId 聚合
    const auth = await resolveUser(request).catch(() => null);
    const recording = createRecording({
      objectKey,
      source,
      exerciseId,
      scriptId,
      referenceText,
      sessionId: typeof sessionId === 'string' ? sessionId : undefined,
      durationSec,
      sizeBytes: file.size,
      mime,
      userId: auth?.user.id,
    });
    return NextResponse.json({ recording });
  } catch (e) {
    return NextResponse.json(
      { error: `录音保存失败：${e instanceof Error ? e.message : '未知错误'}` },
      { status: 500 },
    );
  }
}

/** GET /api/recordings — 我的录音列表（不含已删除；按登录归属过滤，未见他人录音） */
export async function GET(request: NextRequest) {
  const auth = await resolveUser(request).catch(() => null);
  return NextResponse.json({
    recordings: visibleToStudent(listRecordings(), auth?.user.id),
  });
}
