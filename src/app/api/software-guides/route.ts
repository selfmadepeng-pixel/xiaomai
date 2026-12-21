import { NextResponse } from 'next/server';
import { softwareGuides } from '@/lib/data/software-guides';

/** GET /api/software-guides —— 软件指南列表 */
export async function GET() {
  return NextResponse.json({
    guides: softwareGuides
      .filter((g) => g.status === 'published')
      .map((g) => ({
        id: g.id,
        title: g.title,
        software: g.software,
        summary: g.summary,
        stepCount: g.steps.length,
      })),
  });
}
