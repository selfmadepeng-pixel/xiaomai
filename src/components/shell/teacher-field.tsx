/**
 * 教师端背景「源流声场 · 汇聚声场」（4.4 画作版 + 4.6 动态声场）
 * 三层结构：本地画作（不动）→ 暖白遮罩（比学生端更淡的 35%~45% 视觉强度）→ 汇聚动态层。
 * 不做自由漂浮：3 枚音素沿背景轨迹向汇聚点「靠近 6~12px—停留 2s—分开淡出」；
 * 2 处汇聚区域柔光错峰增强（同屏仅一处变化）；轨迹组只做极轻透明度显隐，无位移。
 * 表达「不同声音正在被观察、汇聚和理解」。全部运动发生在页面边缘，不进入图表与卡片。
 * 无 Canvas、无 JS 动画循环；平板减半、移动端关闭汇聚动画；reduced-motion 下全部关闭。
 */
export function TeacherField() {
  return (
    <div className="teacher-field" aria-hidden="true">
      {/* 遮罩：数据卡片区域更安静，汇聚细节保留在左右边缘 */}
      <div className="tf-veil" />

      {/* 汇聚点柔光：无清晰圆形边界，错峰增强，同一时刻只有一处变化 */}
      <span
        className="tf-glow"
        style={{ left: '80%', top: '45%', animationDuration: '20s' }}
      />
      <span
        className="tf-glow tf-glow-b"
        style={{
          left: '18%',
          top: '75%',
          animationDuration: '24s',
          animationDelay: '12s',
        }}
      />

      {/* 轨迹密度：极轻显隐呼吸（18~26s 周期），不产生位移 */}
      <svg
        className="tf-lines"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <path
          d="M 1440 240 C 1330 268 1252 330 1180 402 C 1150 432 1124 448 1096 456"
          fill="none"
          stroke="#7fc4bb"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.07"
        />
        <path
          d="M 1440 560 C 1348 542 1272 512 1204 478 C 1168 460 1136 452 1104 452"
          fill="none"
          stroke="#a9ddf3"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeOpacity="0.06"
        />
        <path
          d="M 0 720 C 92 716 168 728 236 744 C 272 752 306 756 342 754"
          fill="none"
          stroke="#7fc4bb"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.07"
        />
      </svg>

      {/* 汇聚音素：靠近—停留—分开，完整周期 16~24s，仅页面边缘运动 */}
      <span
        className="tf-converge"
        style={{
          left: '86%',
          top: '38%',
          fontSize: 22,
          animationDuration: '18s',
          ['--cx' as never]: '-10px',
          ['--cy' as never]: '8px',
          ['--sx' as never]: '-16px',
          ['--sy' as never]: '14px',
        }}
      >
        a
      </span>
      <span
        className="tf-converge"
        style={{
          left: '76%',
          top: '60%',
          fontSize: 20,
          animationDuration: '22s',
          animationDelay: '7s',
          ['--cx' as never]: '8px',
          ['--cy' as never]: '-10px',
          ['--sx' as never]: '14px',
          ['--sy' as never]: '-16px',
        }}
      >
        i
      </span>
      <span
        className="tf-converge tf-converge-c"
        style={{
          left: '14%',
          top: '70%',
          fontSize: 18,
          animationDuration: '24s',
          animationDelay: '14s',
          ['--cx' as never]: '8px',
          ['--cy' as never]: '9px',
          ['--sx' as never]: '13px',
          ['--sy' as never]: '15px',
        }}
      >
        [ŋ]
      </span>
    </div>
  );
}
