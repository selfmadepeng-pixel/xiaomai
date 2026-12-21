import { redirect } from 'next/navigation';

/** 3.1 起「问题洞察」并入教师首页「学情画像」 */
export default function TeacherInsightsRedirect() {
  redirect('/teacher');
}
