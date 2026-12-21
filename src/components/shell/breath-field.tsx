/**
 * 学生端背景「气息纤维流场 · 呼吸声场」（4.3 画作版 + 4.6 动态声场）
 * 三层结构：本地画作（不动）→ 暖白遮罩（中央安静、边缘可见细节）→ 低透明度动态声场。
 * 动态语言只用课程元素：拼音音素缓慢漂移（≤5 枚，同屏可见 ≤3）、语调轨迹显隐（2 条，
 * 非正弦、含自然停顿）、蜜桃重音节点（2 枚错峰轻亮）、局部薄荷光呼吸（scale 0.98~1.03）。
 * 表达「声音正在练习、呼吸和成长」。无 Canvas、无 JS 动画循环、无音乐符号；
 * 固定层位于内容之下，不拦截事件；平板减半、移动端仅留静态背景与轻微明暗；
 * prefers-reduced-motion 下全部关闭。
 */
export function BreathField() {
  return (
    <div className="breath-field" aria-hidden="true">
      {/* 遮罩：整图视觉强度降低约 25%，中央内容区更安静，无白色椭圆硬边 */}
      <div className="bf-veil" />

      {/* 局部薄荷光呼吸：吸气轻微扩张（0.98~1.03），用户几乎感觉不到边界 */}
      <div className="bf-breath-glow" />

      {/* 语调轨迹：不规则但平滑、含短暂停顿，只做显隐呼吸，不移动 */}
      <svg
        className="bf-lines"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <path
          className="bf-line-a"
          d="M 64 652 C 168 640 236 604 322 608 C 386 611 428 636 484 644 L 556 652 C 636 660 706 646 776 616 C 826 595 878 590 936 596"
          fill="none"
          stroke="#8fd8cf"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.09"
        />
        <path
          className="bf-line-b"
          d="M 986 214 C 1052 192 1112 196 1174 210 C 1236 224 1294 222 1364 200"
          fill="none"
          stroke="#a9ddf3"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.08"
        />
      </svg>

      {/* 蜜桃重音节点：贴近背景原有节点，错峰轻亮，不同时亮起 */}
      <span
        className="bf-node"
        style={{ left: '25%', top: '34%', animationDuration: '17s' }}
      />
      <span
        className="bf-node"
        style={{
          left: '73%',
          top: '39%',
          animationDuration: '19s',
          animationDelay: '9s',
        }}
      />

      {/* 音素漂移：页面两侧与间隙，轻移 8~18px、旋转 ≤3°、错峰循环 */}
      <span
        className="bf-drift"
        style={{
          left: '5%',
          top: '26%',
          fontSize: 24,
          color: '#7fc4bb',
          animationDuration: '16s',
          ['--mx' as never]: '12px',
          ['--my' as never]: '-8px',
          ['--rot' as never]: '2deg',
        }}
      >
        a
      </span>
      <span
        className="bf-drift"
        style={{
          left: '8%',
          top: '58%',
          fontSize: 20,
          color: '#8ecfe8',
          animationDuration: '18s',
          animationDelay: '5s',
          ['--mx' as never]: '10px',
          ['--my' as never]: '9px',
          ['--rot' as never]: '-2deg',
        }}
      >
        o
      </span>
      <span
        className="bf-drift"
        style={{
          left: '90%',
          top: '22%',
          fontSize: 26,
          color: '#7fc4bb',
          animationDuration: '14s',
          animationDelay: '9s',
          ['--mx' as never]: '-14px',
          ['--my' as never]: '-7px',
          ['--rot' as never]: '1.6deg',
        }}
      >
        e
      </span>
      <span
        className="bf-drift bf-drift-4"
        style={{
          left: '93%',
          top: '55%',
          fontSize: 19,
          color: '#8ecfe8',
          animationDuration: '20s',
          animationDelay: '12s',
          ['--mx' as never]: '-12px',
          ['--my' as never]: '10px',
          ['--rot' as never]: '-1.8deg',
        }}
      >
        [i]
      </span>
      <span
        className="bf-drift bf-drift-5"
        style={{
          left: '84%',
          top: '76%',
          fontSize: 22,
          color: '#7fc4bb',
          animationDuration: '15s',
          animationDelay: '2.5s',
          ['--mx' as never]: '-9px',
          ['--my' as never]: '-11px',
          ['--rot' as never]: '2.4deg',
        }}
      >
        ü
      </span>
    </div>
  );
}
