import { redirect } from 'next/navigation';

/** 3.1 起「练习库管理」并入「资料管理」（练习发布/归档在资料管理页内进行） */
export default function TeacherExercisesRedirect() {
  redirect('/teacher/knowledge');
}
