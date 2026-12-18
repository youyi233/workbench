window.__ModuleLoader__.load({
  id: 'dsh-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    const API = '/api/workbench'

    const ICONS = {
      check: 'm4 12 5 5L20 6',
      plus: 'M12 5v14M5 12h14',
      trash: 'M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6',
      edit: 'M4 20h4l10-10-4-4L4 16zM14 6l4 4',
      calendar: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
      folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
      layers: 'm12 3 9 5-9 5-9-5 9-5zM3 13l9 5 9-5',
      clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
      refresh: 'M20 11a8 8 0 0 0-14.9-4M4 4v5h5M4 13a8 8 0 0 0 14.9 4M20 20v-5h-5',
      close: 'M6 6l12 12M18 6 6 18',
      alert: 'M12 4 2.6 20h18.8L12 4zM12 10v4M12 17.2v.2',
      note: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h4',
      search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4',
      dot: 'M12 12h.01',
      inbox: 'M4 13h4l2 3h4l2-3h4M4 13 6 5h12l2 8v6H4z',
      database: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
      server: 'M4 4h16v6H4zM4 14h16v6H4zM7 7h.01M7 17h.01',
      link: 'M9.5 14.5 14.5 9.5M8 11 6 13a3.6 3.6 0 0 0 5.1 5.1l2-2M16 13l2-2a3.6 3.6 0 0 0-5.1-5.1l-2 2',
      user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
      key: 'M15 7a4 4 0 1 0-3.8 5.2L4 19.4V21h3v-2h2v-2h2l1.8-1.8',
      mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
      tag: 'M3 12V4h8l9 9-8 8-9-9zM7 8h.01',
      coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 8l3.5 4 3.5-4M12 12v5M9.5 13h5M9.5 15.5h5',
      eye: 'M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
      eyeOff: 'M4 4l16 16M9.9 5.3A9.6 9.6 0 0 1 12 5c6 0 9.5 6 9.5 6a15 15 0 0 1-2.7 3.4M6.3 7.6A15.7 15.7 0 0 0 2.5 11S6 17 12 17c1.2 0 2.3-.2 3.3-.6',
      copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
      settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M7 14v6',
      branch: 'M6 4v10M6 18a2 2 0 1 0 0 .01M18 7a2 2 0 1 0 0-.01M18 9v2a4 4 0 0 1-4 4H9',
      cloud: 'M7 18a4 4 0 0 1 .6-7.96A5.5 5.5 0 0 1 18 10.5a3.5 3.5 0 0 1-.5 7z',
      upload: 'M12 16V4M8 8l4-4 4 4M4 20h16',
      drive: 'M4 4h16v16H4zM9 4v16',
      chevron: 'M9 6l6 6-6 6',
      chevronLeft: 'M15 6l-6 6 6 6',
      pause: 'M9 5v14M15 5v14',
      play: 'M7 5l12 7-12 7z',
      external: 'M14 4h6v6M20 4l-9.5 9.5M18 14v5.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19.5v-11A1.5 1.5 0 0 1 5.5 7H11',
      chart: 'M4 19V11M10 19V5M16 19v-5M20 19H3',
      flag: 'M6 3v18M6 4.5h11.5l-2 4.25 2 4.25H6',
      sparkles: 'M11 3l1.6 4.4L17 9l-4.4 1.6L11 15l-1.6-4.4L5 9l4.4-1.6zM18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
    }

    // 10 档优先级：p1 最高、p10 最低，默认 p5（中）。
    const PRIORITY_ORDER = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10']
    const DEFAULT_PRIORITY = 'p5'
    const PRIORITY_LABEL = {
      p1: 'P1', p2: 'P2', p3: 'P3', p4: 'P4', p5: 'P5',
      p6: 'P6', p7: 'P7', p8: 'P8', p9: 'P9', p10: 'P10',
    }
    const PRIORITY_NAME = {
      p1: '最高', p2: '很高', p3: '高', p4: '偏高', p5: '中',
      p6: '偏低', p7: '低', p8: '较低', p9: '很低', p10: '最低',
    }
    // 菜单里给一句话解释：光写「P1…P10」会让人猜怎么用。
    const PRIORITY_HINT = {
      p1: '立刻做', p2: '今天优先', p3: '优先排', p4: '本周重点', p5: '常规',
      p6: '可排后', p7: '不着急', p8: '有空再做', p9: '缓一缓', p10: '备选',
    }
    // 老数据里的三档按锚点换算：高=最高、中=中位、低=最低。
    const PRIORITY_ALIAS = { high: 'p1', normal: 'p5', low: 'p10' }
    function priorityId(value) {
      const text = String(value || '').trim().toLowerCase()
      if (PRIORITY_ORDER.includes(text)) return text
      return PRIORITY_ALIAS[text] || DEFAULT_PRIORITY
    }
    // 处理时长分级：到 3 / 7 / 15 / 30 天各升一档，越久标记越重。
    const AGE_TIERS = [
      { key: 'm1', days: 30, label: '超 1 个月' },
      { key: 'd15', days: 15, label: '超 15 天' },
      { key: 'd7', days: 7, label: '超 7 天' },
      { key: 'd3', days: 3, label: '超 3 天' },
    ]
    function ageTier(days) {
      if (days === null) return null
      return AGE_TIERS.find(tier => days >= tier.days) || null
    }
    // 处理时长 = 创建到完成（已完成）或到此刻（未完成）的天数。
    // 老数据可能没有创建时间或完成时间，算不了就不显示，不瞎猜。
    function handleDays(todo) {
      if (!todo.createdAt) return null
      const start = new Date(todo.createdAt).getTime()
      if (Number.isNaN(start)) return null
      let end = Date.now()
      if (todo.done) {
        if (!todo.doneAt) return null
        end = new Date(todo.doneAt).getTime()
        if (Number.isNaN(end)) return null
      }
      return Math.max(0, Math.floor((end - start) / 86400000))
    }
    // 轮动卡一屏显示几条：三条正好一眼扫完，再多就顶到录入框下面去了。
    const SPOT_ROWS = 3
    const CATEGORY_ORDER = ['requirement', 'bug', 'maintenance']
    const CATEGORY_LABEL = { requirement: '需求', bug: 'BUG', maintenance: '日常维护' }
    const CATEGORY_SHORT = { requirement: '需求', bug: 'BUG', maintenance: '维护' }
    const STATUS_LABEL = { active: '进行中', paused: '暂停', done: '已完成' }
    // 标签色只存名字，具体色值在 CSS 的 .tag-* 里，深色主题能跟着调。
    const TAG_COLORS = ['blue', 'green', 'amber', 'violet', 'teal', 'red', 'gray']
    const TAG_COLOR_LABEL = { blue: '蓝', green: '绿', amber: '橙', violet: '紫', teal: '青', red: '红', gray: '灰' }
    const FILTERS = [
      { id: 'open', label: '未完成' },
      { id: 'all', label: '全部' },
      { id: 'done', label: '已完成' },
    ]

    // One shape covers databases, servers, endpoints and login accounts; only
    // the wording changes, so the shared form stays short.
    const RESOURCE_KINDS = ['db', 'server', 'url', 'account']
    const RESOURCE_META = {
      db: {
        label: '数据库',
        icon: 'database',
        name: '例如：商城生产库',
        address: '例如：10.0.0.12:5432 / sh_emall',
        account: '例如：mall_reader',
      },
      server: {
        label: '服务器',
        icon: 'server',
        name: '例如：应用服务器 A',
        address: '例如：10.0.0.21 或 10.0.0.21:22',
        account: '例如：root / deploy',
      },
      url: {
        label: '系统地址',
        icon: 'link',
        name: '例如：测试环境商城',
        address: '例如：http://61.53.229.118:8080/rest',
        account: '登录账号（可选）',
      },
      account: {
        label: '相关账号',
        icon: 'user',
        name: '例如：浪潮接口账号',
        address: '平台或用途地址（可选）',
        account: '账号',
      },
    }

    function formatAmount(value) {
      const number = Number(value)
      if (!Number.isFinite(number) || number <= 0) return ''
      return '¥' + number.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
    }

    function kickoffLabel(value) {
      if (!value) return ''
      return String(value).replace(/-/g, '/') + ' 立项'
    }

    // 立项邮件这一栏可能填的是链接、裸邮箱，也可能只是一句备注。
    // 只有明确能落到浏览器或邮件客户端的才做成可点，其余保持纯文本，
    // 免得点了一下什么都不发生、让人以为坏了。
    function openableUrl(value) {
      const text = String(value || '').trim()
      if (!text || /\s/.test(text)) return ''
      if (/^(https?|mailto):/i.test(text)) return text
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'mailto:' + text
      if (/^www\./i.test(text)) return 'https://' + text
      if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(text)) return 'https://' + text
      return ''
    }

    // 系统地址常被记成 117.160.170.99:9001/EBM/pages/index.html 这种没带协议的样子，
    // 补一个 http:// 就能直接开。乱写的（中文说明、jdbc:oracle:thin:…）保持纯文本。
    function openableAddress(value) {
      const text = String(value || '').trim()
      if (!text || /\s/.test(text)) return ''
      if (/^(https?|mailto):/i.test(text)) return text
      if (/^www\./i.test(text)) return 'http://' + text
      if (/^(\d{1,3}(\.\d{1,3}){3}|[a-z0-9-]+(\.[a-z0-9-]+)+)(:\d{1,5})?(\/|$)/i.test(text)) {
        return 'http://' + text
      }
      return ''
    }

    // 待办链接：支持完整 URL、裸域名、IP:端口和邮箱；没写协议按公网 https、内网 IP http 补。
    function openableLink(value) {
      const text = String(value || '').trim()
      if (!text || /\s/.test(text)) return ''
      if (/^(https?|mailto):/i.test(text)) return text
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'mailto:' + text
      if (/^www\./i.test(text)) return 'https://' + text
      if (/^(\d{1,3}(\.\d{1,3}){3}|[a-z0-9-]+(\.[a-z0-9-]+)+)(:\d{1,5})?(\/|$|\?|#)/i.test(text)) {
        return (/^\d/.test(text) ? 'http://' : 'https://') + text
      }
      if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(text)) return 'https://' + text
      return ''
    }

    // 项目笔记用的轻量 Markdown 渲染：先整体转义再加标签，笔记里贴进来的 HTML 不会被执行。
    function escapeHtml(text) {
      return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
    }
    function renderInlineMarkdown(text) {
      // 行内代码先抽出占位，里面的 * _ 不再参与强调解析。
      const codes = []
      let out = escapeHtml(text).replace(/`([^`\n]+)`/g, (match, code) => {
        codes.push('<code>' + code + '</code>')
        return '\u0000' + (codes.length - 1) + '\u0000'
      })
      out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, url) => {
        if (!/^(https?:|mailto:)/i.test(url)) return match
        return '<a href="' + url + '" target="_blank" rel="noreferrer">' + label + '</a>'
      })
      out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>')
      out = out.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noreferrer">$2</a>')
      return out.replace(/\u0000(\d+)\u0000/g, (match, index) => codes[Number(index)] || '')
    }
    function renderMarkdown(text) {
      const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n')
      const html = []
      let paragraph = []
      let index = 0
      const flush = () => {
        if (paragraph.length === 0) return
        html.push('<p>' + paragraph.map(renderInlineMarkdown).join('<br>') + '</p>')
        paragraph = []
      }
      while (index < lines.length) {
        const line = lines[index]
        if (/^\s*```/.test(line)) {
          flush()
          const lang = line.trim().replace(/^`+/, '').trim()
          const body = []
          index += 1
          while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
            body.push(lines[index])
            index += 1
          }
          if (index < lines.length) index += 1
          html.push('<pre' + (lang ? ' data-lang="' + escapeHtml(lang) + '"' : '') + '><code>' + escapeHtml(body.join('\n')) + '</code></pre>')
          continue
        }
        if (!line.trim()) {
          flush()
          index += 1
          continue
        }
        const heading = line.match(/^(#{1,4})\s+(.*)$/)
        if (heading) {
          flush()
          const level = heading[1].length
          html.push('<h' + level + '>' + renderInlineMarkdown(heading[2].trim()) + '</h' + level + '>')
          index += 1
          continue
        }
        if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
          flush()
          html.push('<hr>')
          index += 1
          continue
        }
        if (/^\s*>\s?/.test(line)) {
          flush()
          const quoted = []
          while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
            quoted.push(lines[index].replace(/^\s*>\s?/, ''))
            index += 1
          }
          html.push('<blockquote>' + quoted.map(renderInlineMarkdown).join('<br>') + '</blockquote>')
          continue
        }
        const bullet = line.match(/^(\s*)([-*+])\s+(.*)$/)
        const ordered = line.match(/^(\s*)(\d+)[.)]\s+(.*)$/)
        if (bullet || ordered) {
          flush()
          const tag = bullet ? 'ul' : 'ol'
          html.push('<' + tag + '>')
          while (index < lines.length) {
            const nextBullet = lines[index].match(/^(\s*)([-*+])\s+(.*)$/)
            const nextOrdered = lines[index].match(/^(\s*)(\d+)[.)]\s+(.*)$/)
            if (tag === 'ul' && nextBullet) html.push('<li>' + renderInlineMarkdown(nextBullet[3]) + '</li>')
            else if (tag === 'ol' && nextOrdered) html.push('<li>' + renderInlineMarkdown(nextOrdered[3]) + '</li>')
            else break
            index += 1
          }
          html.push('</' + tag + '>')
          continue
        }
        paragraph.push(line)
        index += 1
      }
      flush()
      return html.join('\n')
    }

    // 项目简称：没维护就取项目名前两个字；待办卡片右上角的小徽标用它。
    function projectShortName(project) {
      if (!project) return ''
      const custom = Array.from(String(project.shortName || '').trim()).slice(0, 2).join('')
      if (custom) return custom
      return Array.from(String(project.name || '').trim()).slice(0, 2).join('')
    }
    // 同一个项目在每张卡片上颜色一致；同时出现的不同项目颜色互不相同。
    // 前 6 个项目用主题常用色；更多项目时用避开常用色相位的补充色（黄绿/黄绿/草绿/青/紫/玫红），
    // 超过一轮后再小幅偏移色相、调整饱和度和明度，保证还能区分开。
    const PROJECT_BADGE_TONES = ['blue', 'violet', 'teal', 'amber', 'green', 'rose']
    const PROJECT_BADGE_EXTRA_HUES = [50, 86, 110, 200, 290, 320]
    const PROJECT_BADGE_LAP_VARIANTS = [
      { dh: 0, s: 62, l: 44 },
      { dh: 14, s: 66, l: 35 },
      { dh: -14, s: 54, l: 54 },
      { dh: 24, s: 58, l: 40 },
      { dh: -24, s: 68, l: 48 },
    ]
    function projectBadgeAppearance(index) {
      if (index < PROJECT_BADGE_TONES.length) {
        return { className: 'tone-' + PROJECT_BADGE_TONES[index], style: null }
      }
      const k = index - PROJECT_BADGE_TONES.length
      const slot = k % PROJECT_BADGE_EXTRA_HUES.length
      const lap = Math.floor(k / PROJECT_BADGE_EXTRA_HUES.length)
      const variant = PROJECT_BADGE_LAP_VARIANTS[lap % PROJECT_BADGE_LAP_VARIANTS.length]
      const lapTurn = Math.floor(lap / PROJECT_BADGE_LAP_VARIANTS.length)
      const hue = (((PROJECT_BADGE_EXTRA_HUES[slot] + variant.dh + lapTurn * 29) % 360) + 360) % 360
      return {
        className: 'tone-custom',
        style: { '--wb-badge-color': 'hsl(' + Math.round(hue) + ' ' + variant.s + '% ' + variant.l + '%)' },
      }
    }
    // 项目按创建时间固定排序分配颜色：待办数量变化导致项目重排、新增项目都不会打乱旧项目颜色。
    function buildProjectBadgeMap(projects) {
      const ordered = [...projects].sort((left, right) => {
        const byTime = String(left.createdAt || '').localeCompare(String(right.createdAt || ''))
        if (byTime !== 0) return byTime
        return String(left.id || '').localeCompare(String(right.id || ''))
      })
      const map = new Map()
      ordered.forEach((project, index) => map.set(project.id, projectBadgeAppearance(index)))
      return map
    }

    function Icon({ name, size = 16, className = '' }) {
      return h('svg', {
        className,
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      }, h('path', { d: ICONS[name] || ICONS.dot }))
    }

    // 按钮在途时的转圈：不依赖图标库，纯 CSS 旋转。
    function Spinner({ size = 12 }) {
      return h('span', { className: 'wb-spin', style: { width: size + 'px', height: size + 'px' } })
    }

    function SidebarIcon({ size = 18 }) {
      return h('span', { className: 'wb-side-icon' },
        h('svg', {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 3.2, y: 4, width: 4.8, height: 16, rx: 1.6 }),
        h('rect', { x: 9.6, y: 4, width: 4.8, height: 10, rx: 1.6 }),
        h('rect', { x: 16, y: 4, width: 4.8, height: 13, rx: 1.6 })))
    }

    async function api(path, body, signal) {
      const method = body === undefined ? 'GET' : 'POST'
      const headers = { Accept: 'application/json' }
      if (method === 'POST') {
        headers['Content-Type'] = 'application/json'
        headers['X-Workbench-Action'] = '1'
      }
      const response = await fetch(API + path, {
        method,
        headers,
        body: method === 'POST' ? JSON.stringify(body) : undefined,
        signal,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        const error = new Error(data.error || '请求失败（' + response.status + '）')
        error.code = data.code
        error.status = response.status
        throw error
      }
      return data
    }

    function todayKey() {
      const now = new Date()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      return now.getFullYear() + '-' + month + '-' + day
    }

    function dayDiff(due) {
      const today = todayKey()
      if (!due) return 0
      const left = new Date(today + 'T00:00:00').getTime()
      const right = new Date(due + 'T00:00:00').getTime()
      if (Number.isNaN(right)) return 0
      return Math.round((right - left) / 86400000)
    }

    function dueLabel(due) {
      const diff = dayDiff(due)
      if (diff === 0) return '今天到期'
      if (diff === 1) return '明天到期'
      if (diff === -1) return '逾期 1 天'
      if (diff < -1) return '逾期 ' + (-diff) + ' 天'
      if (diff <= 7) return diff + ' 天后到期'
      return due.slice(5).replace('-', ' 月 ') + ' 日到期'
    }

    function shortTime(iso) {
      if (!iso) return ''
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return ''
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return month + '/' + day
    }

    function clockTime(iso) {
      if (!iso) return ''
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return ''
      const hour = String(date.getHours()).padStart(2, '0')
      const minute = String(date.getMinutes()).padStart(2, '0')
      const second = String(date.getSeconds()).padStart(2, '0')
      return hour + ':' + minute + ':' + second
    }

    // 轮动面板要说清「这条挂了多久」：待办越老越该被翻出来看。
    function ageLabel(iso) {
      if (!iso) return '未记录创建时间'
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return '未记录创建时间'
      const days = Math.floor((Date.now() - date.getTime()) / 86400000)
      if (days <= 0) return '今天创建'
      if (days === 1) return '昨天创建'
      return days + ' 天前创建'
    }

    function pathKey(value) {
      return String(value || '').replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()
    }

    function basename(value) {
      const parts = String(value || '').replace(/\\/g, '/').split('/').filter(Boolean)
      return parts[parts.length - 1] || String(value || '')
    }

    function isAbsolutePath(value) {
      return /^[A-Za-z]:[\\/]/.test(value) || String(value).startsWith('/') || String(value).startsWith('\\\\')
    }

    function workspaceState(workspace) {
      if (!workspace.exists) return { tone: 'danger', text: '路径失效' }
      if (!workspace.registered) return { tone: 'warn', text: '未登记' }
      return { tone: 'ok', text: '已关联' }
    }

    function Empty({ icon = 'inbox', title, hint }) {
      return h('div', { className: 'wb-empty' },
        h('div', { className: 'wb-empty-icon' }, h(Icon, { name: icon, size: 22 })),
        h('p', { className: 'wb-empty-title' }, title),
        hint ? h('p', { className: 'wb-empty-hint' }, hint) : null)
    }

    function TodoEditor({ draft, projects, saving, onChange, onSave, onCancel }) {
      const set = patch => onChange({ ...draft, ...patch })
      const needSchedule = draft.category === 'requirement'
      const missing = needSchedule && (!(Number(draft.hours) > 0) || !draft.due)
      return h('div', { className: 'wb-editor' },
        h('input', {
          className: 'wb-input wb-input-title',
          value: draft.title,
          autoFocus: true,
          placeholder: '待办标题',
          onChange: event => set({ title: event.target.value }),
          onKeyDown: event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              onSave()
            }
            if (event.key === 'Escape') {
              event.preventDefault()
              onCancel()
            }
          },
        }),
        h('textarea', {
          className: 'wb-input wb-textarea',
          value: draft.note,
          rows: 3,
          placeholder: '备注（可选）',
          onChange: event => set({ note: event.target.value }),
        }),
        h('label', { className: 'wb-field' },
          h('span', null, '链接（可选）'),
          h('input', {
            className: 'wb-input wb-input-link',
            value: draft.link || '',
            placeholder: 'https://… 相关工单、文档或页面地址；保存后卡片上会出现「链接」按钮',
            onChange: event => set({ link: event.target.value }),
          })),
        h('div', { className: 'wb-editor-row' },
          h('label', { className: 'wb-field' },
            h('span', null, '类型'),
            h('select', {
              className: 'wb-input',
              value: draft.category,
              onChange: event => set({ category: event.target.value }),
            }, CATEGORY_ORDER.map(id => h('option', { key: id, value: id }, CATEGORY_LABEL[id])))),
          h('label', { className: 'wb-field' },
            h('span', null, '优先级'),
            h('select', {
              className: 'wb-input',
              value: priorityId(draft.priority),
              onChange: event => set({ priority: event.target.value }),
            }, PRIORITY_ORDER.map(id => h('option', { key: id, value: id },
              PRIORITY_LABEL[id] + ' ' + PRIORITY_NAME[id])))),
          h('label', { className: 'wb-field' },
            h('span', null, needSchedule ? '到期时间（必填）' : '截止日期'),
            h('input', {
              className: 'wb-input' + (needSchedule && !draft.due ? ' need' : ''),
              type: 'date',
              value: draft.due,
              onChange: event => set({ due: event.target.value }),
            })),
          needSchedule
            ? h('label', { className: 'wb-field' },
              h('span', null, '工时（小时）'),
              h('input', {
                className: 'wb-input' + (!(Number(draft.hours) > 0) ? ' need' : ''),
                type: 'number',
                min: '0.5',
                step: '0.5',
                value: draft.hours,
                placeholder: '例如 8',
                onChange: event => set({ hours: event.target.value }),
              }))
            : null,
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '所属项目'),
            h('select', {
              className: 'wb-input',
              value: draft.projectId,
              onChange: event => set({ projectId: event.target.value }),
            },
            h('option', { value: '' }, '不关联项目'),
            projects.map(project => h('option', { key: project.id, value: project.id }, project.name))))),
        missing ? h('p', { className: 'wb-compose-hint' }, '需求类待办需要同时填写工时和到期时间。') : null,
        h('div', { className: 'wb-editor-actions' },
          h('button', { className: 'wb-btn wb-btn-ghost', onClick: onCancel }, '取消'),
          h('button', {
            className: 'wb-btn wb-btn-primary' + (saving ? ' is-pending' : ''),
            onClick: onSave,
            disabled: saving || !draft.title.trim() || missing,
          }, saving ? h(Spinner, null) : Icon({ name: 'check', size: 14 }), saving ? '保存中…' : '保存')))
    }

    function ProjectCard({ project, armed, busy, onEdit, onDelete, onAddTodo, onOpenTodos, onCopyName, onOpenLink }) {
      const counts = project.counts || { total: 0, open: 0, done: 0 }
      const percent = counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0
      const resources = project.resources || []

      const facts = [
        project.manager ? { key: 'manager', icon: 'user', text: '经理 ' + project.manager } : null,
        project.code ? { key: 'code', icon: 'tag', text: project.code } : null,
        project.amount ? { key: 'amount', icon: 'coin', text: formatAmount(project.amount) } : null,
        project.kickoff ? { key: 'kickoff', icon: 'calendar', text: kickoffLabel(project.kickoff) } : null,
        project.kickoffMail
          ? { key: 'mail', icon: 'mail', text: project.kickoffMail, href: openableUrl(project.kickoffMail) }
          : null,
      ].filter(Boolean)

      const kindCounts = RESOURCE_KINDS
        .map(kind => ({ kind, count: resources.filter(item => item.kind === kind).length }))
        .filter(item => item.count > 0)

      return h('article', { className: 'wb-project status-' + (project.status || 'active') },
        h('div', { className: 'wb-project-head' },
          h('div', { className: 'wb-project-title' },
            h('button', {
              className: 'wb-project-name',
              title: '点击复制项目名称：' + project.name,
              onClick: () => onCopyName(project.name),
            },
            h('span', { className: 'wb-project-name-text' }, project.name),
            h(Icon, { name: 'copy', size: 11, className: 'wb-project-copy' })),
            h('span', { className: 'wb-pill ' + project.status }, STATUS_LABEL[project.status] || '进行中')),
          h('div', { className: 'wb-row-actions' },
            h('button', {
              className: 'wb-icon-btn', title: '编辑项目', disabled: busy, onClick: () => onEdit(project),
            }, Icon({ name: 'edit', size: 14 })),
            h('button', {
              className: 'wb-icon-btn' + (armed ? ' danger' : ''),
              title: armed ? '再点一次确认删除' : '删除项目',
              disabled: busy,
              onClick: () => onDelete(project),
            }, Icon({ name: armed ? 'alert' : 'trash', size: 14 })))),
        project.description ? h('p', { className: 'wb-project-desc' }, project.description) : null,
        facts.length > 0
          ? h('div', { className: 'wb-facts' }, facts.map(fact => (fact.href
            ? h('button', {
              key: fact.key,
              className: 'wb-fact wb-fact-action',
              title: '在浏览器打开：' + fact.text,
              onClick: () => onOpenLink(fact.href),
            },
            h(Icon, { name: fact.icon, size: 11 }),
            h('span', { className: 'wb-fact-text' }, fact.text),
            h(Icon, { name: 'external', size: 10, className: 'wb-fact-go' }))
            : h('span', {
              key: fact.key,
              className: 'wb-fact',
              title: fact.text,
            }, h(Icon, { name: fact.icon, size: 11 }), h('span', { className: 'wb-fact-text' }, fact.text)))))
          : null,
        String(project.note || '').trim()
          ? h('button', {
            className: 'wb-note-chip',
            title: '查看 / 编辑项目笔记（支持 Markdown）',
            onClick: () => onEdit(project, 'note'),
          }, h(Icon, { name: 'note', size: 12 }), h('span', null, '笔记'))
          : null,
        kindCounts.length > 0
          ? h('button', {
            className: 'wb-res-summary',
            title: '查看和维护' + kindCounts.map(item => RESOURCE_META[item.kind].label + ' ' + item.count).join('、'),
            onClick: () => onEdit(project, 'resources'),
          }, kindCounts.map(item => h('span', { key: item.kind, className: 'wb-chip wb-chip-res' },
            h(Icon, { name: RESOURCE_META[item.kind].icon, size: 11 }),
            RESOURCE_META[item.kind].label,
            h('b', null, item.count))),
          h('span', { className: 'wb-chip wb-chip-res muted' }, '共 ' + resources.length + ' 项'))
          : h('button', {
            className: 'wb-res-empty',
            title: '维护这个项目的数据库、服务器、系统地址和账号',
            onClick: () => onEdit(project, 'resources'),
          },
          h(Icon, { name: 'database', size: 12 }),
          h('span', null, '数据库 / 服务器 / 系统地址 / 账号'),
          h('span', { className: 'wb-res-empty-add' }, '＋ 维护')),
        h('div', { className: 'wb-project-ws' },
          project.workspaces.length === 0
            ? h('span', { className: 'wb-hint' }, Icon({ name: 'layers', size: 12 }), '未关联 DSH 工作区')
            : project.workspaces.map(workspace => {
              const state = workspaceState(workspace)
              return h('span', {
                key: workspace.path,
                className: 'wb-chip wb-chip-ws ' + state.tone,
                title: workspace.path + '\n' + state.text,
              },
              Icon({ name: 'layers', size: 11 }),
              h('span', { className: 'wb-chip-text' }, workspace.title),
              h('span', { className: 'wb-dot ' + state.tone }))
            })),
        counts.total > 0
          ? h('button', {
            className: 'wb-progress-row',
            title: '在待办里只看这个项目的 ' + counts.total + ' 条待办',
            onClick: () => onOpenTodos(project),
          },
          h('div', { className: 'wb-progress' }, h('div', { className: 'wb-progress-fill', style: { width: percent + '%' } })),
          h('span', { className: 'wb-progress-text' }, counts.done + '/' + counts.total + ' 已完成'),
          h('span', { className: 'wb-progress-go' }, '待办', h(Icon, { name: 'chevron', size: 11 })))
          : h('p', { className: 'wb-hint' }, '暂无待办'),
        h('div', { className: 'wb-project-foot' },
          counts.open > 0
            ? h('button', { className: 'wb-open-link', onClick: () => onOpenTodos(project), title: '在待办里查看这个项目的未完成待办' },
              counts.open + ' 条未完成', h(Icon, { name: 'chevron', size: 11 }))
            : null,
          h('div', { className: 'wb-row-actions' },
            h('button', { className: 'wb-btn wb-btn-ghost', onClick: () => onAddTodo(project) }, Icon({ name: 'plus', size: 13 }), '添加待办'))))
    }

    function ResourceRow({ resource, revealed, onToggleReveal, onCopy, onEdit, onRemove, onOpen }) {
      const meta = RESOURCE_META[resource.kind] || RESOURCE_META.db
      // 只有「系统地址」这一类做成一键打开：数据库连接串、跳板机主机名点开也没有意义。
      // 地址写成 117.160.170.99:9001/EBM 这种没带协议的，补 http:// 再交给系统浏览器。
      const href = resource.kind === 'url' ? openableAddress(resource.address) : ''
      return h('div', { className: 'wb-res' },
        h('span', { className: 'wb-res-icon' }, h(Icon, { name: meta.icon, size: 14 })),
        h('div', { className: 'wb-res-body' },
          h('div', { className: 'wb-res-name' }, resource.name || resource.address || '未命名'),
          h('div', { className: 'wb-res-meta' },
            resource.address
              ? (href
                ? h('button', {
                  className: 'wb-res-addr wb-res-addr-link',
                  title: '在浏览器打开 ' + resource.address,
                  onClick: () => onOpen?.(href),
                },
                h('span', { className: 'wb-res-addr-text' }, resource.address),
                h(Icon, { name: 'external', size: 10, className: 'wb-fact-go' }))
                : h('span', { className: 'wb-res-addr', title: resource.address }, resource.address))
              : null,
            resource.account ? h('span', { className: 'wb-res-account' },
              h(Icon, { name: 'user', size: 10 }), resource.account) : null,
            resource.secret
              ? h('span', { className: 'wb-res-secret' },
                h('span', { className: revealed ? '' : 'masked' }, revealed ? resource.secret : '••••••'),
                h('button', {
                  className: 'wb-icon-btn tiny',
                  title: revealed ? '隐藏密码' : '显示密码',
                  onClick: onToggleReveal,
                }, h(Icon, { name: revealed ? 'eyeOff' : 'eye', size: 12 })),
                h('button', { className: 'wb-icon-btn tiny', title: '复制密码', onClick: () => onCopy(resource.secret) },
                  h(Icon, { name: 'copy', size: 12 })))
              : null),
          resource.note ? h('p', { className: 'wb-res-note' }, resource.note) : null),
        h('div', { className: 'wb-row-actions' },
          h('button', { className: 'wb-icon-btn', title: '编辑这条', onClick: onEdit }, h(Icon, { name: 'edit', size: 13 })),
          h('button', { className: 'wb-icon-btn', title: '从清单移除（保存项目后生效）', onClick: onRemove },
            h(Icon, { name: 'trash', size: 13 }))))
    }

    function ResourceForm({ form, onChange, onCommit, onCancel }) {
      const meta = RESOURCE_META[form.kind] || RESOURCE_META.db
      const set = patch => onChange({ ...form, ...patch })
      const ready = Boolean((form.name || '').trim() || (form.address || '').trim() || (form.account || '').trim())
      return h('div', { className: 'wb-res-form' },
        h('div', { className: 'wb-seg wb-seg-block' },
          RESOURCE_KINDS.map(kind => h('button', {
            key: kind,
            className: 'wb-seg-item' + (form.kind === kind ? ' on' : ''),
            onClick: () => set({ kind }),
          }, h(Icon, { name: RESOURCE_META[kind].icon, size: 12 }), RESOURCE_META[kind].label))),
        h('div', { className: 'wb-form-row' },
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '名称 / 用途'),
            h('input', {
              className: 'wb-input',
              value: form.name,
              placeholder: meta.name,
              onChange: event => set({ name: event.target.value }),
            })),
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '地址'),
            h('input', {
              className: 'wb-input',
              value: form.address,
              placeholder: meta.address,
              onChange: event => set({ address: event.target.value }),
            }))),
        h('div', { className: 'wb-form-row' },
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '账号'),
            h('input', {
              className: 'wb-input',
              value: form.account,
              placeholder: meta.account,
              onChange: event => set({ account: event.target.value }),
            })),
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '密码 / 密钥'),
            h('input', {
              className: 'wb-input',
              value: form.secret,
              placeholder: '以明文存进本机数据文件',
              onChange: event => set({ secret: event.target.value }),
            }))),
        h('label', { className: 'wb-field' },
          h('span', null, '备注'),
          h('input', {
            className: 'wb-input',
            value: form.note,
            placeholder: '例如：只读账号 / 走 VPN 才能连 / 每周日备份',
            onChange: event => set({ note: event.target.value }),
          })),
        h('div', { className: 'wb-form-actions' },
          h('button', { className: 'wb-btn wb-btn-ghost', onClick: onCancel }, '取消'),
          h('button', { className: 'wb-btn wb-btn-primary', onClick: onCommit, disabled: !ready },
            Icon({ name: 'check', size: 13 }), '存入清单')))
    }

    function ProjectDialog({ dialog, workspaces, todos, saving, onChange, onSave, onClose, onNotify, onOpenLink }) {
      const draft = dialog.draft
      const [pane, setPane] = useState(dialog.pane || 'info')
      const [manual, setManual] = useState('')
      const [manualError, setManualError] = useState('')
      const [resourceForm, setResourceForm] = useState(null)
      const [reveal, setReveal] = useState('')
      // AI 识别：粘贴一段文字拆成资源条目，先放进草稿清单，保存项目才落盘。
      const [aiText, setAiText] = useState('')
      const [aiBusy, setAiBusy] = useState(false)
      const [aiError, setAiError] = useState('')
      // 笔记页签：默认编辑（贴东西），点「预览」看 Markdown 渲染效果。
      const [noteMode, setNoteMode] = useState('edit')
      const selected = draft.workspaces || []
      const resources = draft.resources || []

      useEffect(() => {
        const onKey = event => {
          if (event.key !== 'Escape') return
          if (saving) return
          if (resourceForm) setResourceForm(null)
          else onClose()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [onClose, resourceForm, saving])

      const set = patch => onChange({ ...draft, ...patch })
      const isSelected = path => selected.some(item => pathKey(item.path) === pathKey(path))

      const toggle = workspace => {
        const next = isSelected(workspace.path)
          ? selected.filter(item => pathKey(item.path) !== pathKey(workspace.path))
          : [...selected, { id: workspace.id, title: workspace.title, path: workspace.path }]
        set({ workspaces: next })
      }

      const addManual = () => {
        const value = manual.trim()
        if (!value) return
        if (!isAbsolutePath(value)) {
          setManualError('请填写绝对路径，例如 D:\\projects\\demo')
          return
        }
        if (isSelected(value)) {
          setManualError('这个路径已经关联过了。')
          return
        }
        setManualError('')
        set({ workspaces: [...selected, { id: value, title: basename(value), path: value }] })
        setManual('')
      }

      const linkedTodos = todos.filter(todo => draft.id && todo.projectId === draft.id)

      const commitResource = () => {
        if (!resourceForm) return
        const entry = { ...resourceForm }
        if (!entry.name.trim() && !entry.address.trim() && !entry.account.trim()) return
        if (!entry.id) entry.id = 'r-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
        const exists = resources.some(item => item.id === entry.id)
        set({
          resources: exists
            ? resources.map(item => (item.id === entry.id ? entry : item))
            : [...resources, entry],
        })
        setResourceForm(null)
      }

      const aiParseResources = async () => {
        const text = aiText.trim()
        if (!text || aiBusy) return
        setAiBusy(true)
        setAiError('')
        try {
          const result = await api('/ai/resources', { text })
          const incoming = Array.isArray(result.resources) ? result.resources : []
          const keyOf = item => [item.kind, item.name, item.address, item.account]
            .map(value => String(value || '').trim())
            .join('\u0000')
          const seen = new Set(resources.map(keyOf))
          const fresh = []
          for (const item of incoming) {
            const key = keyOf(item)
            if (seen.has(key)) continue
            seen.add(key)
            fresh.push({
              id: 'r-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
              kind: RESOURCE_KINDS.includes(item.kind) ? item.kind : 'db',
              name: item.name || '',
              address: item.address || '',
              account: item.account || '',
              secret: item.secret || '',
              note: item.note || '',
            })
          }
          if (fresh.length === 0) {
            setAiError(incoming.length > 0
              ? '识别出的条目和清单里已有的重复，没有新增。'
              : '没有识别到可用的资源条目，补充地址、账号等关键信息再试。')
            return
          }
          set({ resources: [...resources, ...fresh] })
          setAiText('')
          onNotify('AI 已识别 ' + fresh.length + ' 条资源，核对后点「保存」生效')
        } catch (error) {
          setAiError(error.message || 'AI 识别失败，请重试')
        } finally {
          setAiBusy(false)
        }
      }

      const copySecret = async value => {
        if (!value) return
        try {
          await navigator.clipboard.writeText(value)
          onNotify('已复制到剪贴板')
        } catch {
          onNotify('复制失败，请手动选中复制', 'warn')
        }
      }

      const panes = [
        { id: 'info', label: '项目信息' },
        { id: 'resources', label: '资源与账号', count: resources.length, showZero: true },
        { id: 'note', label: '笔记', count: String(draft.note || '').trim() ? 1 : 0 },
        { id: 'workspaces', label: 'DSH 工作区', count: selected.length },
      ]

      const paneBar = h('div', { className: 'wb-seg wb-seg-block' },
        panes.map(item => h('button', {
          key: item.id,
          className: 'wb-seg-item' + (pane === item.id ? ' on' : ''),
          onClick: () => setPane(item.id),
        }, item.label, item.count || item.showZero ? h('span', { className: 'wb-seg-count' }, item.count || 0) : null)))

      const infoPane = h('div', { className: 'wb-pane-box' },
        h('div', { className: 'wb-form-row' },
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '项目名称'),
            h('input', {
              className: 'wb-input wb-input-title',
              value: draft.name,
              autoFocus: true,
              placeholder: '例如：神火商城 · 退货流程改造',
              onChange: event => set({ name: event.target.value }),
            })),
          h('label', { className: 'wb-field wb-field-short' },
            h('span', null, '简称（最多 2 字）'),
            h('input', {
              className: 'wb-input wb-input-short',
              value: draft.shortName || '',
              maxLength: 2,
              placeholder: Array.from(String(draft.name || '').trim()).slice(0, 2).join('') || '自动',
              title: '留空时默认取项目名称前两个字，待办卡片右上角会显示这个简称',
              onChange: event => set({ shortName: Array.from(event.target.value).slice(0, 2).join('') }),
            }))),
        h('label', { className: 'wb-field' },
          h('span', null, '描述'),
          h('textarea', {
            className: 'wb-input wb-textarea',
            value: draft.description,
            rows: 3,
            placeholder: '这个项目要做什么、卡在哪、下一步是什么',
            onChange: event => set({ description: event.target.value }),
          })),
        h('label', { className: 'wb-field' },
          h('span', null, '状态'),
          h('div', { className: 'wb-seg' },
            ['active', 'paused', 'done'].map(status => h('button', {
              key: status,
              className: 'wb-seg-item' + (draft.status === status ? ' on' : ''),
              onClick: () => set({ status }),
            }, STATUS_LABEL[status])))),
        h('div', { className: 'wb-form-row' },
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '项目经理'),
            h('input', {
              className: 'wb-input',
              value: draft.manager || '',
              placeholder: '例如：张伟',
              onChange: event => set({ manager: event.target.value }),
            })),
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '项目编码'),
            h('input', {
              className: 'wb-input',
              value: draft.code || '',
              placeholder: '例如：SH-2026-012',
              onChange: event => set({ code: event.target.value }),
            }))),
        h('div', { className: 'wb-form-row' },
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '项目金额（元）'),
            h('input', {
              className: 'wb-input',
              type: 'number',
              min: '0',
              step: '0.01',
              value: draft.amount ?? '',
              placeholder: '留空表示不填，例如 1280000',
              onChange: event => set({ amount: event.target.value }),
            })),
          h('label', { className: 'wb-field wb-field-grow' },
            h('span', null, '立项时间'),
            h('input', {
              className: 'wb-input',
              type: 'date',
              value: draft.kickoff || '',
              onChange: event => set({ kickoff: event.target.value }),
            }))),
        h('label', { className: 'wb-field' },
          h('span', null, '立项邮件'),
          h('input', {
            className: 'wb-input',
            value: draft.kickoffMail || '',
            placeholder: '邮件主题、邮件链接或审批单号',
            onChange: event => set({ kickoffMail: event.target.value }),
          })),
        h('p', { className: 'wb-section-hint' }, '只有项目名称是必填的，其余留空就不会显示在卡片上。'))

      const resourcesPane = h('div', { className: 'wb-pane-box' },
        h('p', { className: 'wb-section-hint' },
          '数据库、服务器、系统地址和账号都记在这里。密码只写进本机数据文件，卡片和搜索都不会显示；清单改动要点「保存」才生效。'),
        h('div', { className: 'wb-ai-box' },
          h('div', { className: 'wb-ai-head' },
            h(Icon, { name: 'sparkles', size: 13 }),
            h('span', { className: 'wb-ai-title' }, 'AI 识别文本'),
            h('span', { className: 'wb-hint' }, '粘贴一段账号、地址、密码说明，自动拆进对应字段')),
          h('textarea', {
            className: 'wb-input wb-textarea wb-ai-text',
            rows: 3,
            value: aiText,
            disabled: aiBusy,
            placeholder: '例如：测试库 10.0.0.12:5432/sh_emall，账号 mall_reader，密码 ****；后台 http://61.53.229.118:8080/admin 账号 admin 密码 ****；跳板机 10.0.0.21:22 root/****',
            onChange: event => {
              setAiText(event.target.value)
              if (aiError) setAiError('')
            },
          }),
          aiError ? h('p', { className: 'wb-error-text' }, aiError) : null,
          h('div', { className: 'wb-ai-actions' },
            h('span', { className: 'wb-hint' }, '识别结果先放进下面的清单，可编辑后再保存'),
            h('button', {
              className: 'wb-btn wb-btn-ai',
              disabled: aiBusy || !aiText.trim(),
              onClick: aiParseResources,
            },
            aiBusy ? h(Spinner, null) : h(Icon, { name: 'sparkles', size: 13 }),
            aiBusy ? '识别中…' : 'AI 识别并填入'))),
        resourceForm
          ? h(ResourceForm, {
            form: resourceForm,
            onChange: setResourceForm,
            onCommit: commitResource,
            onCancel: () => setResourceForm(null),
          })
          : h('button', {
            className: 'wb-btn wb-btn-ghost wb-btn-block',
            onClick: () => setResourceForm({
              id: '', kind: 'db', name: '', address: '', account: '', secret: '', note: '',
            }),
          }, h(Icon, { name: 'plus', size: 13 }), '添加数据库 / 服务器 / 地址 / 账号'),
        resources.length === 0
          ? h('p', { className: 'wb-hint wb-hint-block' }, '还没有资源条目。测试库、跳板机、环境地址、接口账号都可以先记进来。')
          : RESOURCE_KINDS.map(kind => {
            const items = resources.filter(item => item.kind === kind)
            if (items.length === 0) return null
            return h('div', { key: kind, className: 'wb-res-group' },
              h('div', { className: 'wb-res-group-head' },
                h(Icon, { name: RESOURCE_META[kind].icon, size: 12 }),
                h('span', null, RESOURCE_META[kind].label),
                h('span', { className: 'wb-hint' }, items.length + ' 项')),
              items.map(item => h(ResourceRow, {
                key: item.id,
                resource: item,
                revealed: reveal === item.id,
                onToggleReveal: () => setReveal(reveal === item.id ? '' : item.id),
                onCopy: copySecret,
                onOpen: onOpenLink,
                onEdit: () => setResourceForm({ ...item }),
                onRemove: () => set({ resources: resources.filter(entry => entry.id !== item.id) }),
              })))
          }))

      const workspacesPane = h('div', { className: 'wb-pane-box' },
        h('p', { className: 'wb-section-hint' },
          '勾选 DSH 里已登记的工作区，项目会记住它对应的代码目录；工作区被移出 DSH 或目录不存在时，项目卡片上会给出提示。'),
        workspaces.length === 0
          ? h('p', { className: 'wb-hint wb-hint-block' }, 'DSH 还没有登记任何工作区，可以先在 DSH 里打开一个目录。')
          : h('div', { className: 'wb-ws-list' },
            workspaces.map(workspace => h('button', {
              key: workspace.path,
              className: 'wb-ws-item' + (isSelected(workspace.path) ? ' on' : ''),
              onClick: () => toggle(workspace),
            },
            h('span', { className: 'wb-ws-box' }, isSelected(workspace.path) ? Icon({ name: 'check', size: 11 }) : null),
            h('span', { className: 'wb-ws-text' },
              h('span', { className: 'wb-ws-name' }, workspace.title),
              h('span', { className: 'wb-ws-path' }, workspace.path))))),
        h('div', { className: 'wb-manual' },
          h('input', {
            className: 'wb-input',
            value: manual,
            placeholder: '手动添加工作区路径（绝对路径）',
            onChange: event => {
              setManual(event.target.value)
              setManualError('')
            },
            onKeyDown: event => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addManual()
              }
            },
          }),
          h('button', { className: 'wb-btn wb-btn-ghost', onClick: addManual, disabled: !manual.trim() }, Icon({ name: 'plus', size: 13 }), '添加')),
        manualError ? h('p', { className: 'wb-error-text' }, manualError) : null,
        selected.length > 0
          ? h('div', { className: 'wb-selected' },
            selected.map(workspace => h('span', { key: workspace.path, className: 'wb-chip wb-chip-ws', title: workspace.path },
              Icon({ name: 'layers', size: 11 }),
              h('span', { className: 'wb-chip-text' }, workspace.title),
              h('button', {
                className: 'wb-chip-x',
                title: '取消关联',
                onClick: () => set({ workspaces: selected.filter(item => pathKey(item.path) !== pathKey(workspace.path)) }),
              }, Icon({ name: 'close', size: 10 })))))
          : null,
        dialog.mode === 'edit' && linkedTodos.length > 0
          ? h('div', { className: 'wb-subsection' },
            h('div', { className: 'wb-section-head' }, h('h3', null, '项目里的待办'), h('span', { className: 'wb-hint' }, linkedTodos.length + ' 条')),
            h('ul', { className: 'wb-mini-list' },
              linkedTodos.slice(0, 6).map(todo => h('li', { key: todo.id, className: todo.done ? 'done' : '' },
                h('span', { className: 'wb-mini-dot' }),
                h('span', { className: 'wb-mini-text' }, todo.title),
                todo.due ? h('span', { className: 'wb-mini-meta' }, shortTime(todo.due + 'T00:00:00')) : null)),
              linkedTodos.length > 6 ? h('li', { className: 'wb-mini-more' }, '还有 ' + (linkedTodos.length - 6) + ' 条') : null))
          : null)

      const noteText = draft.note || ''
      const notePane = h('div', { className: 'wb-pane-box' },
        h('div', { className: 'wb-note-head' },
          h('div', { className: 'wb-note-title' },
            h(Icon, { name: 'note', size: 13 }),
            h('span', null, '项目笔记'),
            h('span', { className: 'wb-hint' }, '支持 Markdown，乱七八糟的信息直接整段贴进来')),
          h('div', { className: 'wb-seg' },
            h('button', {
              className: 'wb-seg-item' + (noteMode === 'edit' ? ' on' : ''),
              onClick: () => setNoteMode('edit'),
            }, '编辑'),
            h('button', {
              className: 'wb-seg-item' + (noteMode === 'preview' ? ' on' : ''),
              onClick: () => setNoteMode('preview'),
            }, '预览'))),
        noteMode === 'preview'
          ? (noteText.trim()
            ? h('div', { className: 'wb-md-preview', dangerouslySetInnerHTML: { __html: renderMarkdown(noteText) } })
            : h('p', { className: 'wb-hint wb-hint-block' }, '笔记还是空的，切到「编辑」贴点东西进来。'))
          : h('textarea', {
            className: 'wb-input wb-textarea wb-note-input',
            rows: 14,
            value: noteText,
            spellCheck: false,
            placeholder: '# 项目笔记\n\n聊天记录、会议纪要、排查过程、临时链接，直接整段贴进来……\n\n- 支持 # 标题、- 列表、**加粗**、`行内代码`、> 引用、代码块、[链接](https://...)',
            onChange: event => set({ note: event.target.value }),
          }),
        h('div', { className: 'wb-note-foot' },
          h('span', { className: 'wb-hint' }, 'Markdown 快捷：# 标题 · - 列表 · **加粗** · `代码` · > 引用 · 代码块'),
          h('span', { className: 'wb-note-count' }, noteText.length + ' 字')),
        h('p', { className: 'wb-section-hint' }, '笔记只保存在本机项目数据里，不参与卡片搜索，也不显示在项目卡片上；点弹窗底部「保存」才生效。'))

      return h('div', {
        className: 'wb-overlay',
        onMouseDown: event => {
          if (saving) return
          if (event.target === event.currentTarget) onClose()
        },
      },
      h('div', { className: 'wb-dialog wb-dialog-wide', role: 'dialog', 'aria-modal': true },
        h('div', { className: 'wb-dialog-head' },
          h('h2', null, dialog.mode === 'edit' ? '编辑项目' : '新建项目'),
          h('button', { className: 'wb-icon-btn', onClick: onClose, title: '关闭' }, Icon({ name: 'close', size: 15 }))),
        h('div', { className: 'wb-dialog-body' },
          paneBar,
          pane === 'info' ? infoPane : (pane === 'resources' ? resourcesPane : (pane === 'note' ? notePane : workspacesPane))),
        h('div', { className: 'wb-dialog-foot' },
          h('button', { className: 'wb-btn wb-btn-ghost', onClick: onClose, disabled: saving }, '取消'),
          h('button', {
            className: 'wb-btn wb-btn-primary' + (saving ? ' is-pending' : ''),
            onClick: onSave,
            disabled: saving || !draft.name.trim(),
          }, saving ? h(Spinner, null) : null, saving ? '保存中…' : dialog.mode === 'edit' ? '保存' : '创建项目'))))
    }

    function SettingsDialog({ settings, sync, busy, onSave, onTest, onSync, onClose }) {
      const [draft, setDraft] = useState({ mode: settings.mode, git: { ...settings.git } })
      const [test, setTest] = useState(null)
      const [testing, setTesting] = useState(false)
      const [saving, setSaving] = useState(false)
      const testingRef = useRef(false)
      const savingRef = useRef(false)
      const git = draft.git
      const setGit = patch => setDraft(current => ({ ...current, git: { ...current.git, ...patch } }))
      const last = settings.lastSync
      const isGit = draft.mode === 'git'

      useEffect(() => {
        const onKey = event => {
          if (event.key === 'Escape' && !saving && !testing) onClose()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [onClose, saving, testing])

      const runTest = async () => {
        if (testingRef.current) return
        testingRef.current = true
        setTesting(true)
        setTest(null)
        try {
          const result = await onTest(draft)
          setTest(result || { ok: false, message: '测试没有返回结果' })
        } catch (error) {
          setTest({ ok: false, message: error.message })
        } finally {
          testingRef.current = false
          setTesting(false)
        }
      }

      const save = async () => {
        if (savingRef.current) return
        savingRef.current = true
        setSaving(true)
        try {
          if (await onSave(draft)) onClose()
        } finally {
          savingRef.current = false
          setSaving(false)
        }
      }

      const field = (label, value, onChange, placeholder = '', grow = false) => h('label', {
        className: 'wb-field' + (grow ? ' wb-field-grow' : ''),
      },
      h('span', null, label),
      h('input', {
        className: 'wb-input',
        value,
        placeholder,
        onChange: event => onChange(event.target.value),
      }))

      const segBar = h('div', { className: 'wb-seg wb-seg-block' },
        h('button', {
          className: 'wb-seg-item' + (isGit ? '' : ' on'),
          onClick: () => setDraft(current => ({ ...current, mode: 'local' })),
        }, h(Icon, { name: 'drive', size: 12 }), '本地文件'),
        h('button', {
          className: 'wb-seg-item' + (isGit ? ' on' : ''),
          onClick: () => setDraft(current => ({ ...current, mode: 'git' })),
        }, h(Icon, { name: 'branch', size: 12 }), 'Git 仓库'))

      const localPane = h('div', { className: 'wb-pane-box' },
        h('p', { className: 'wb-section-hint' }, '数据就存在本机这一个 JSON 文件里，不涉及 git、不联网、不推送。'),
        h('label', { className: 'wb-field' },
          h('span', null, '数据文件'),
          h('input', { className: 'wb-input', value: settings.localPath, readOnly: true })),
        h('p', { className: 'wb-section-hint' },
          '想多台机器共用或留版本历史，切到「Git 仓库」，填一个空仓库地址即可；切换时数据会跟着搬过去。'))

      const gitPane = h('div', { className: 'wb-pane-box' },
        h('p', { className: 'wb-section-hint' },
          '数据改存到下面这个本地目录里的 JSON 文件，改动会合并成一次 commit；开启自动推送后还会 push 到远端。'
          + '目录不存在会自动创建：远端有提交就 clone，空仓库就 init。凭据用这台机器已有的 git 配置（SSH key / credential helper），插件不保存任何账号密码。'),
        field('仓库地址', git.remote, value => setGit({ remote: value }),
          'https://github.com/you/workbench-data.git 或 git@github.com:you/workbench-data.git（留空只建本地仓库）'),
        field('本地目录', git.dir, value => setGit({ dir: value }), settings.defaults.dir),
        h('div', { className: 'wb-form-row' },
          field('分支', git.branch, value => setGit({ branch: value }), 'main', true),
          field('数据文件名', git.fileName, value => setGit({ fileName: value }), 'data.json', true)),
        h('div', { className: 'wb-form-row' },
          field('提交人姓名', git.authorName, value => setGit({ authorName: value }), settings.defaults.authorName, true),
          field('提交人邮箱', git.authorEmail, value => setGit({ authorEmail: value }), settings.defaults.authorEmail, true)),
        field('提交说明', git.message, value => setGit({ message: value }), settings.defaults.message),

        h('div', { className: 'wb-subsection' },
          h('div', { className: 'wb-section-head' }, h('h3', null, '什么时候同步')),
          h('div', { className: 'wb-seg wb-seg-block' },
            h('button', {
              className: 'wb-seg-item' + (git.syncMode === 'immediate' ? '' : ' on'),
              onClick: () => setGit({ syncMode: 'idle' }),
            }, h(Icon, { name: 'clock', size: 12 }), '停手后再同步'),
            h('button', {
              className: 'wb-seg-item' + (git.syncMode === 'immediate' ? ' on' : ''),
              onClick: () => setGit({ syncMode: 'immediate' }),
            }, h(Icon, { name: 'upload', size: 12 }), '每次改动立刻同步')),
          h('p', { className: 'wb-section-hint' },
            git.syncMode === 'immediate'
              ? '每改一处就 commit 一次，历史会比较碎，而且每次保存都要等 git 跑完。'
              : '改完不马上提交，等你停手一段时间后合并成一次 commit + push；期间连续改多少处都算一次。'),
          git.syncMode === 'immediate'
            ? null
            : h('div', { className: 'wb-form-row' },
              h('label', { className: 'wb-field wb-field-grow' },
                h('span', null, '停手多少秒后同步'),
                h('input', {
                  className: 'wb-input',
                  type: 'number',
                  min: '1',
                  max: '3600',
                  value: git.idleSeconds,
                  onChange: event => setGit({ idleSeconds: event.target.value }),
                })),
              h('label', { className: 'wb-field wb-field-grow' },
                h('span', null, '最长等待（秒）'),
                h('input', {
                  className: 'wb-input',
                  type: 'number',
                  min: '1',
                  max: '3600',
                  value: git.maxWaitSeconds,
                  onChange: event => setGit({ maxWaitSeconds: event.target.value }),
                }))),
          git.syncMode === 'immediate'
            ? null
            : h('p', { className: 'wb-section-hint' },
              '一直不停手也不会拖太久：从第一处改动算起，最多等 ' + (git.maxWaitSeconds || 300) + ' 秒就强制同步一次。')),

        h('label', { className: 'wb-check-row' },
          h('input', {
            type: 'checkbox',
            checked: git.autoPush !== false,
            onChange: event => setGit({ autoPush: event.target.checked }),
          }),
          h('span', null, '同步时自动 push 到远端'),
          h('span', { className: 'wb-hint' }, git.remote ? '' : '（没填仓库地址时会跳过推送）')),
        test
          ? h('div', { className: 'wb-test-box ' + (test.ok ? 'ok' : 'bad') },
            h(Icon, { name: test.ok ? 'check' : 'alert', size: 13 }),
            h('span', null, test.message),
            test.gitVersion ? h('span', { className: 'wb-hint' }, test.gitVersion) : null)
          : null)

      const pendingBox = sync?.pending
        ? h('div', { className: 'wb-test-box ok' },
          Icon({ name: 'clock', size: 13 }),
          h('span', null,
            sync.pendingCount + ' 处改动还没提交，'
            + (sync.nextSyncAt ? '预计 ' + clockTime(sync.nextSyncAt) + ' 自动同步' : '稍后自动同步')),
          h('span', { className: 'wb-hint' }, '点「立即同步」可以不等'))
        : null

      const lastBox = last
        ? h('div', { className: 'wb-section' },
          h('div', { className: 'wb-section-head' },
            h('h3', null, '上次同步'),
            h('span', { className: 'wb-hint' }, clockTime(last.at) || shortTime(last.at))),
          h('p', { className: 'wb-section-hint' },
            (last.ok ? '成功' : '失败') + ' · ' + (last.message || '无说明')
            + (last.commit ? ' · ' + last.commit : '')
            + (last.branch ? ' · ' + last.branch : '')))
        : null

      const foot = h('div', { className: 'wb-dialog-foot' },
        h('button', {
          className: 'wb-btn wb-btn-ghost' + (testing ? ' is-pending' : ''),
          onClick: runTest,
          disabled: busy || testing || saving || !isGit,
          title: isGit ? '检查 git 是否可用、远端是否能访问' : '本地模式不需要测试',
        }, testing ? h(Spinner, null) : Icon({ name: 'settings', size: 13 }), testing ? '测试中…' : '测试连接'),
        settings.mode === 'git'
          ? h('button', {
            className: 'wb-btn wb-btn-ghost' + (busy && !saving && !testing ? ' is-pending' : ''),
            onClick: onSync,
            disabled: busy || saving || testing,
          }, busy && !saving && !testing ? h(Spinner, null) : Icon({ name: 'upload', size: 13 }), '立即同步')
          : null,
        h('span', { className: 'wb-stat-spacer' }),
        h('button', { className: 'wb-btn wb-btn-ghost', onClick: onClose, disabled: saving || testing }, '取消'),
        h('button', {
          className: 'wb-btn wb-btn-primary' + (saving ? ' is-pending' : ''),
          onClick: save,
          disabled: busy || saving || testing,
        }, saving ? h(Spinner, null) : null, saving ? '保存中…' : '保存'))

      return h('div', {
        className: 'wb-overlay',
        onMouseDown: event => {
          if (saving) return
          if (event.target === event.currentTarget) onClose()
        },
      },
      h('div', { className: 'wb-dialog wb-dialog-wide', role: 'dialog', 'aria-modal': true },
        h('div', { className: 'wb-dialog-head' },
          h('h2', null, '数据存储'),
          h('button', { className: 'wb-icon-btn', onClick: onClose, title: '关闭' }, Icon({ name: 'close', size: 15 }))),
        h('div', { className: 'wb-dialog-body' }, segBar, isGit ? gitPane : localPane, pendingBox, lastBox),
        foot))
    }

    // 标签维护：改名、改色、删除、新建。改名要防重名，删除会从所有待办上摘掉，
    // 所以删除按钮留了「再点一次确认」。
    function TagDialog({ tags, busy, onCreate, onUpdate, onRemove, onClose }) {
      const [names, setNames] = useState({})
      const [newName, setNewName] = useState('')
      const [newColor, setNewColor] = useState('blue')
      const [armed, setArmed] = useState('')

      // 标签列表是父组件刷新后传进来的，本地只留「正在编辑的名字」。
      useEffect(() => {
        setNames(current => {
          const next = { ...current }
          for (const tag of tags) {
            if (!(tag.id in next)) next[tag.id] = tag.name
          }
          for (const id of Object.keys(next)) {
            if (!tags.some(tag => tag.id === id)) delete next[id]
          }
          return next
        })
      }, [tags])

      const commitName = tag => {
        const name = String(names[tag.id] ?? tag.name).trim()
        if (!name || name === tag.name) {
          setNames(current => ({ ...current, [tag.id]: tag.name }))
          return
        }
        onUpdate({ id: tag.id, name })
      }

      const submitNew = () => {
        const name = newName.trim()
        if (!name) return
        onCreate({ name, color: newColor })
        setNewName('')
      }

      return h('div', {
        className: 'wb-overlay',
        onMouseDown: event => {
          if (event.target === event.currentTarget) onClose()
        },
      },
      h('div', { className: 'wb-dialog', role: 'dialog', 'aria-modal': true },
        h('div', { className: 'wb-dialog-head' },
          h('h2', null, '标签维护'),
          h('button', { className: 'wb-icon-btn', onClick: onClose, title: '关闭' }, Icon({ name: 'close', size: 15 }))),
        h('div', { className: 'wb-dialog-body' },
          h('p', { className: 'wb-tag-hint' }, '右键待办卡片可以勾选标签；这里是标签本身的维护，改名不影响已挂上的待办。'),
          tags.length === 0
            ? h('p', { className: 'wb-tag-hint' }, '还没有标签，在下面建一个。')
            : h('div', { className: 'wb-tag-list' }, tags.map(tag => h('div', { key: tag.id, className: 'wb-tag-row' },
              h('i', { className: 'wb-tag-dot tag-' + tag.color }),
              h('input', {
                className: 'wb-input',
                value: names[tag.id] ?? tag.name,
                disabled: busy,
                onChange: event => setNames(current => ({ ...current, [tag.id]: event.target.value })),
                onBlur: () => commitName(tag),
                onKeyDown: event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    commitName(tag)
                    event.currentTarget.blur()
                  }
                  if (event.key === 'Escape') {
                    event.stopPropagation()
                    setNames(current => ({ ...current, [tag.id]: tag.name }))
                  }
                },
              }),
              h('select', {
                className: 'wb-input wb-tag-color',
                value: tag.color,
                disabled: busy,
                title: '标签颜色',
                onChange: event => onUpdate({ id: tag.id, color: event.target.value }),
              }, TAG_COLORS.map(color => h('option', { key: color, value: color }, TAG_COLOR_LABEL[color]))),
              h('button', {
                className: 'wb-icon-btn' + (armed === tag.id ? ' danger' : ''),
                title: armed === tag.id ? '再点一次删除，会从所有待办上摘掉' : '删除标签',
                disabled: busy,
                onClick: () => {
                  if (armed === tag.id) {
                    onRemove(tag)
                    setArmed('')
                    return
                  }
                  setArmed(tag.id)
                },
              }, h(Icon, { name: armed === tag.id ? 'alert' : 'trash', size: 14 }))))),
          h('div', { className: 'wb-tag-new' },
            h('input', {
              className: 'wb-input',
              value: newName,
              placeholder: '新标签名称，例如「等测试提测」',
              disabled: busy,
              onChange: event => setNewName(event.target.value),
              onKeyDown: event => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submitNew()
                }
              },
            }),
            h('select', {
              className: 'wb-input wb-tag-color',
              value: newColor,
              disabled: busy,
              title: '新标签颜色',
              onChange: event => setNewColor(event.target.value),
            }, TAG_COLORS.map(color => h('option', { key: color, value: color }, TAG_COLOR_LABEL[color]))),
            h('button', {
              className: 'wb-btn wb-btn-primary',
              disabled: busy || !newName.trim(),
              onClick: submitNew,
            }, busy ? h(Spinner, null) : h(Icon, { name: 'plus', size: 13 }), '添加'))),
        h('div', { className: 'wb-dialog-foot' },
          h('button', { className: 'wb-btn wb-btn-ghost', onClick: onClose }, '关闭'))))
    }

    // 周报导出和模板维护共用一个弹窗：「改了模板想马上看效果」是最顺手的动作。
    // 模板语法只有 {{变量}} 一种，多行内容（表格/清单）全由后端生成。
    function ReportDialog({ report, onClose, onNotify, onState }) {
      const variables = useMemo(() => (report && Array.isArray(report.variables) ? report.variables : []), [report])
      const totalVars = variables.reduce((total, group) => total + group.items.length, 0)
      const [weekOffset, setWeekOffset] = useState(0)
      const [plan, setPlan] = useState(null)
      const [loading, setLoading] = useState(true)
      const [busy, setBusy] = useState('')
      const [mode, setMode] = useState('preview')
      const [draft, setDraft] = useState((report && report.template) || '')
      const [savedPath, setSavedPath] = useState('')
      const [showVars, setShowVars] = useState(true)
      const areaRef = useRef(null)
      // 连点「上一周」时，早发的请求可能后回来，别让它盖掉新的那份。
      const ticketRef = useRef(0)

      const loadPlan = useCallback(async offset => {
        const ticket = ticketRef.current + 1
        ticketRef.current = ticket
        setLoading(true)
        setSavedPath('')
        try {
          const data = await api('/report/preview', { weekOffset: offset })
          if (ticket === ticketRef.current) setPlan(data)
        } catch (error) {
          if (ticket === ticketRef.current) onNotify(error.message || '生成周报失败', 'error')
        } finally {
          if (ticket === ticketRef.current) setLoading(false)
        }
      }, [onNotify])

      useEffect(() => { loadPlan(weekOffset) }, [weekOffset, loadPlan])

      const copyReport = async () => {
        if (!plan) return
        try {
          await navigator.clipboard.writeText(plan.markdown)
          onNotify('已复制周报 Markdown')
        } catch {
          onNotify('复制失败，请在预览里手动选中', 'warn')
        }
      }

      const exportFile = async () => {
        if (!plan || busy) return
        setBusy('export')
        try {
          const data = await api('/report/export', { weekOffset })
          setSavedPath(data.path)
          onNotify('已保存到 ' + data.path)
          if (data.sync) onState(current => ({ ...current, sync: data.sync }))
        } catch (error) {
          onNotify(error.message || '导出失败', 'error')
        } finally {
          setBusy('')
        }
      }

      const saveTemplate = async reset => {
        if (busy) return
        setBusy(reset ? 'reset' : 'save')
        try {
          const data = await api('/report/template', reset ? { reset: true } : { body: draft })
          setDraft(data.template)
          onState(() => data)
          onNotify(reset ? '已恢复默认模板' : '模板已保存')
          setMode('preview')
          loadPlan(weekOffset)
        } catch (error) {
          onNotify(error.message || '保存模板失败', 'error')
        } finally {
          setBusy('')
        }
      }

      // 点参数插到光标处，而不是一律追加到末尾：改中间某个位置时不用再手动搬。
      const insertVar = key => {
        const token = '{{' + key + '}}'
        const area = areaRef.current
        if (!area) {
          setDraft(current => current + token)
          return
        }
        const start = typeof area.selectionStart === 'number' ? area.selectionStart : draft.length
        const end = typeof area.selectionEnd === 'number' ? area.selectionEnd : start
        setDraft(draft.slice(0, start) + token + draft.slice(end))
        window.setTimeout(() => {
          area.focus()
          try {
            area.setSelectionRange(start + token.length, start + token.length)
          } catch {
            // 少数环境不支持 selectionRange，插进去就够了。
          }
        }, 0)
      }

      const weekBar = h('div', { className: 'wb-report-bar' },
        h('div', { className: 'wb-report-nav' },
          h('button', {
            className: 'wb-icon-btn',
            title: '上一周',
            onClick: () => setWeekOffset(value => value - 1),
          }, h(Icon, { name: 'chevron', size: 13, className: 'wb-flip' })),
          h('span', { className: 'wb-report-week' },
            plan ? plan.week.label : '—',
            h('em', null, plan ? '第 ' + plan.week.weekNumber + ' 周' : '')),
          h('button', {
            className: 'wb-icon-btn',
            title: '下一周',
            onClick: () => setWeekOffset(value => value + 1),
          }, h(Icon, { name: 'chevron', size: 13 }))),
        weekOffset !== 0
          ? h('button', { className: 'wb-btn wb-btn-ghost', onClick: () => setWeekOffset(0) }, '回到本周')
          : null,
        h('span', { className: 'wb-stat-spacer' }),
        h('div', { className: 'wb-seg' },
          h('button', {
            className: 'wb-seg-item' + (mode === 'preview' ? ' on' : ''),
            onClick: () => setMode('preview'),
          }, '预览'),
          h('button', {
            className: 'wb-seg-item' + (mode === 'template' ? ' on' : ''),
            onClick: () => setMode('template'),
          }, '模板')))

      const summaryBar = h('div', { className: 'wb-report-sum' },
        h('span', { className: 'wb-chip wb-cat requirement' }, '本周完成 ' + (plan ? plan.summary.done : 0) + ' 条'),
        plan && plan.summary.doneHours > 0
          ? h('span', { className: 'wb-chip wb-hours-chip' }, plan.summary.doneHours + 'h')
          : null,
        h('span', { className: 'wb-chip' }, '未完成 ' + (plan ? plan.summary.open : 0) + ' 条'),
        plan && plan.summary.overdue > 0
          ? h('span', { className: 'wb-chip danger' }, '逾期 ' + plan.summary.overdue + ' 条')
          : null,
        plan && plan.unknown.length > 0
          ? h('span', { className: 'wb-chip danger', title: '模板里这些变量后端不认识，会原样留在报告里' },
            '未知变量 ' + plan.unknown.join('、'))
          : null)

      const previewPane = h('div', { className: 'wb-report-pane' },
        summaryBar,
        loading && !plan
          ? h('div', { className: 'wb-report-loading' }, h(Spinner, { size: 14 }), '正在生成…')
          : h('pre', { className: 'wb-report-preview' }, plan ? plan.markdown : ''),
        h('p', { className: 'wb-hint' },
          '导出会写到 ' + ((report && report.filesDir) || '数据目录下的 reports') + '，文件名按周固定，重复导出覆盖当周那份。'))

      const templatePane = h('div', { className: 'wb-report-pane' },
        h('p', { className: 'wb-hint' },
          '模板里写 {{变量名}}，导出时替换成真实内容。下面列出的参数点一下就会插到光标处；写错的变量会原样留下，预览上方会提示。'),
        h('textarea', {
          className: 'wb-input wb-report-textarea',
          ref: areaRef,
          value: draft,
          rows: 12,
          spellCheck: false,
          onChange: event => setDraft(event.target.value),
        }),
        h('div', { className: 'wb-report-tpl-bar' },
          h('span', { className: 'wb-hint' }, draft.length + ' / 20000 字符'),
          h('span', { className: 'wb-stat-spacer' }),
          h('button', {
            className: 'wb-btn wb-btn-ghost',
            disabled: Boolean(busy),
            onClick: () => saveTemplate(true),
          }, busy === 'reset' ? h(Spinner, null) : null, '恢复默认'),
          h('button', {
            className: 'wb-btn wb-btn-primary' + (busy === 'save' ? ' is-pending' : ''),
            disabled: Boolean(busy),
            onClick: () => saveTemplate(false),
          }, busy === 'save' ? h(Spinner, null) : h(Icon, { name: 'check', size: 13 }), '保存模板')),
        h('div', { className: 'wb-vars' },
          h('button', {
            className: 'wb-vars-head',
            onClick: () => setShowVars(value => !value),
          },
          h(Icon, { name: 'chevron', size: 11, className: showVars ? 'wb-vars-open' : '' }),
          '可用参数 ' + totalVars + ' 个 · 点一下插入到光标处'),
          showVars
            ? h('div', { className: 'wb-vars-body' }, variables.map((group, index) => h('div', {
              key: group.group || 'group-' + index,
              className: 'wb-vars-group',
            },
              h('div', { className: 'wb-vars-title' }, group.group),
              group.items.map(item => h('button', {
                key: item.key,
                className: 'wb-var-row',
                title: item.desc,
                onClick: () => insertVar(item.key),
              },
              h('code', null, '{{' + item.key + '}}'),
              h('span', { className: 'wb-var-desc' }, item.desc),
              item.sample ? h('span', { className: 'wb-var-sample' }, '例 ' + item.sample) : null)))))
            : null))

      return h('div', {
        className: 'wb-overlay',
        onMouseDown: event => {
          if (event.target === event.currentTarget) onClose()
        },
      },
      h('div', { className: 'wb-dialog wb-dialog-wide', role: 'dialog', 'aria-modal': true },
        h('div', { className: 'wb-dialog-head' },
          h('h2', null, '导出周计划'),
          h('button', { className: 'wb-icon-btn', onClick: onClose, title: '关闭' }, Icon({ name: 'close', size: 15 }))),
        h('div', { className: 'wb-dialog-body' },
          mode === 'template' ? null : weekBar,
          mode === 'template' ? templatePane : previewPane),
        mode === 'template'
          ? h('div', { className: 'wb-dialog-foot' },
            h('span', { className: 'wb-hint' }, '保存后立即按新模板生成'),
            h('span', { className: 'wb-stat-spacer' }),
            h('button', { className: 'wb-btn wb-btn-ghost', onClick: onClose }, '关闭'))
          : h('div', { className: 'wb-dialog-foot' },
            savedPath ? h('span', { className: 'wb-report-path', title: savedPath }, '已保存：' + savedPath) : null,
            h('span', { className: 'wb-stat-spacer' }),
            h('button', { className: 'wb-btn wb-btn-ghost', disabled: !plan || Boolean(busy), onClick: copyReport },
              Icon({ name: 'copy', size: 13 }), '复制 Markdown'),
            h('button', {
              className: 'wb-btn wb-btn-primary' + (busy === 'export' ? ' is-pending' : ''),
              disabled: !plan || Boolean(busy),
              onClick: exportFile,
            }, busy === 'export' ? h(Spinner, null) : h(Icon, { name: 'drive', size: 13 }), '保存到文件'))))
    }

    function Panel() {
      const [state, setState] = useState(null)
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const [tab, setTab] = useState('todos')
      const [filter, setFilter] = useState('open')
      const [projectStatus, setProjectStatus] = useState('all')
      const [projectFilter, setProjectFilter] = useState('')
      const [categoryFilter, setCategoryFilter] = useState('')
      const [query, setQuery] = useState('')
      const [composer, setComposer] = useState({
        title: '',
        category: 'maintenance',
        priority: DEFAULT_PRIORITY,
        hours: '',
        due: '',
        projectId: '',
      })
      const [editor, setEditor] = useState(null)
      const [dialog, setDialog] = useState(null)
      const [settingsOpen, setSettingsOpen] = useState(false)
      const [reportOpen, setReportOpen] = useState(false)
      const [armed, setArmed] = useState('')
      const [pending, setPending] = useState('')
      const [toast, setToast] = useState(null)
      // 右键菜单记坐标和待办 ID：位置要跟鼠标走，所以不能只存「打开没打开」。
      const [tagMenu, setTagMenu] = useState(null)
      // 点卡片上的「优先级」弹的小菜单：改优先级比编辑整条待办频繁，值得两步内改完。
      const [priorityMenu, setPriorityMenu] = useState(null)
      // P1 优先序号菜单：点 P1 头上的序号圆点弹出，选 1..N 调整处理顺序。
      const [orderMenu, setOrderMenu] = useState(null)
      const [tagOpen, setTagOpen] = useState(false)
      // 右侧轮动面板：光标只记位置，按长度取模，列表变了也不会越界。
      const [spotCursor, setSpotCursor] = useState(0)
      const [spotPaused, setSpotPaused] = useState(false)
      // 从轮动面板点进去的那条要滚到眼前闪一下，否则点完像没反应。
      const [focusTodo, setFocusTodo] = useState('')
      const titleRef = useRef(null)
      const toastTimer = useRef(0)
      // setState 是异步的，连点两次时第二次点击拿到的 busy 还是 false。
      // 写操作靠这个 ref 做同步单飞：前一个没结束时，后面的点击直接丢弃。
      const pendingRef = useRef('')

      const flash = useCallback((text, tone = 'ok') => {
        setToast({ text, tone })
        window.clearTimeout(toastTimer.current)
        toastTimer.current = window.setTimeout(() => setToast(null), 2800)
      }, [])

      useEffect(() => () => window.clearTimeout(toastTimer.current), [])

      const load = useCallback(async (silent = false) => {
        if (!silent) setBusy(true)
        try {
          const data = await api('/state')
          setState(data)
          setError('')
        } catch (loadError) {
          setError(loadError.message)
        } finally {
          if (!silent) setBusy(false)
        }
      }, [])

      useEffect(() => {
        load(true)
        const onFocus = () => load(true)
        window.addEventListener('focus', onFocus)
        return () => window.removeEventListener('focus', onFocus)
      }, [load])

      // 后台同步完成后界面要自己跟上，否则状态条会一直停在「待同步」。
      useEffect(() => {
        if (!state?.sync?.pending) return
        const timer = window.setInterval(() => load(true), 4000)
        return () => window.clearInterval(timer)
      }, [state?.sync?.pending, load])

      const act = useCallback(async (path, body, okText) => {
        if (pendingRef.current) return null
        pendingRef.current = path
        setPending(path)
        setBusy(true)
        try {
          const data = await api(path, body)
          setState(data)
          setError('')
          // 数据已经落盘。失败要盖过普通提示；只是攒着等同步则顺带说一句。
          if (data?.sync && data.sync.ok === false && !data.sync.pending) {
            flash('已存到本地，但同步失败：' + data.sync.message, 'warn')
          } else if (okText) {
            const waiting = data?.sync?.pending && data.sync.syncMode !== 'immediate'
            flash(okText + (waiting ? '，停手 ' + data.sync.idleSeconds + ' 秒后自动同步' : ''))
          }
          return data
        } catch (actionError) {
          setError(actionError.message)
          flash(actionError.message, 'error')
          return null
        } finally {
          pendingRef.current = ''
          setPending('')
          setBusy(false)
        }
      }, [flash])

      useEffect(() => {
        if (!armed) return
        const timer = window.setTimeout(() => setArmed(''), 4000)
        return () => window.clearTimeout(timer)
      }, [armed])

      const todos = state?.todos ?? []
      const projects = state?.projects ?? []
      const workspaces = state?.workspaces ?? []
      const stats = state?.stats ?? {}
      const projectMap = useMemo(() => new Map(projects.map(project => [project.id, project])), [projects])
      const projectBadgeMap = useMemo(() => buildProjectBadgeMap(projects), [projects])
      const tags = state?.tags ?? []
      const tagMap = useMemo(() => new Map(tags.map(tag => [tag.id, tag])), [tags])
      const needle = query.trim().toLowerCase()

      const visibleTodos = useMemo(() => todos.filter(todo => {
        if (filter === 'open' && todo.done) return false
        if (filter === 'done' && !todo.done) return false
        if (categoryFilter && todo.category !== categoryFilter) return false
        if (projectFilter === 'none') {
          if (todo.projectId) return false
        } else if (projectFilter && todo.projectId !== projectFilter) {
          return false
        }
        if (!needle) return true
        return [todo.title, todo.note, CATEGORY_LABEL[todo.category] || '', todo.hours ? String(todo.hours) : '']
          .join('\n')
          .toLowerCase()
          .includes(needle)
      }), [todos, filter, categoryFilter, projectFilter, needle])

      const visibleProjects = useMemo(() => projects.filter(project => {
        if (projectStatus !== 'all' && project.status !== projectStatus) return false
        if (!needle) return true
        const resourceText = (project.resources || [])
          .map(item => [item.name, item.address, item.account, item.note].join(' '))
          .join('\n')
        return [
          project.name,
          project.description,
          project.manager,
          project.code,
          project.kickoffMail,
          project.kickoff,
          resourceText,
          project.workspaces.map(item => item.path).join('\n'),
        ]
          .join('\n')
          .toLowerCase()
          .includes(needle)
      }), [projects, projectStatus, needle])

      // 轮动只跟「全部未完成」有关，不跟着筛选走：筛出来只剩 0 条时它不该空着。
      // 按创建时间从老到新排，最久没动的那条最先露脸。
      const spotTodos = useMemo(() => todos
        .filter(todo => !todo.done)
        .slice()
        .sort((a, b) => {
          const left = String(a.createdAt || '')
          const right = String(b.createdAt || '')
          if (left === right) return String(a.id).localeCompare(String(b.id))
          return left < right ? -1 : 1
        }), [todos])

      const spotTotal = spotTodos.length
      // 列表缩短后 cursor 可能越界，取模而不是再写一遍 state。
      const spotStart = spotTotal ? spotCursor % spotTotal : 0
      // 一屏三条一起滚：每次只挪一条，看起来像列表在往上走，不会整页跳。
      // 走到末尾绕着接回开头，所以窗口永远是满的（不足三条时就按实际条数）。
      const spotRows = spotTotal === 0
        ? []
        : Array.from({ length: Math.min(SPOT_ROWS, spotTotal) },
          (unused, index) => spotTodos[(spotStart + index) % spotTotal])
      const spotEnd = Math.min(spotStart + spotRows.length, spotTotal)

      const stepSpot = useCallback(delta => {
        setSpotCursor(current => current + delta)
      }, [])

      useEffect(() => {
        if (spotPaused || spotTotal <= 1) return
        const timer = window.setInterval(() => {
          // 窗口在后台时别偷偷翻页：回来看到的一直是最新那条才符合直觉。
          if (typeof document !== 'undefined' && document.hidden) return
          setSpotCursor(current => current + 1)
        }, 5000)
        return () => window.clearInterval(timer)
      }, [spotPaused, spotTotal])

      // 点轮动面板：先回到「未完成」并清掉所有筛选，再滚到那张卡闪一下。
      const jumpToTodo = useCallback(todo => {
        if (!todo) return
        setTab('todos')
        setFilter('open')
        setQuery('')
        setCategoryFilter('')
        setProjectFilter('')
        setFocusTodo(todo.id)
      }, [])

      useEffect(() => {
        if (!focusTodo) return
        const timer = window.setTimeout(() => {
          const node = typeof document !== 'undefined'
            ? document.querySelector('[data-todo-id="' + focusTodo + '"]')
            : null
          // jsdom 里没有 scrollIntoView，有则滚、没有就只闪一下。
          if (node && typeof node.scrollIntoView === 'function') {
            node.scrollIntoView({ block: 'center', behavior: 'smooth' })
          }
          if (node) {
            node.classList.add('wb-todo-flash')
            window.setTimeout(() => node.classList.remove('wb-todo-flash'), 1700)
          }
          setFocusTodo('')
        }, 80)
        return () => window.clearTimeout(timer)
      }, [focusTodo, visibleTodos])

      const addTodo = async () => {
        const title = composer.title.trim()
        if (!title) {
          titleRef.current?.focus()
          return
        }
        const wantSchedule = composer.category === 'requirement'
        if (wantSchedule && !(Number(composer.hours) > 0)) {
          flash('需求类待办要填工时（小时）', 'error')
          return
        }
        if (wantSchedule && !composer.due) {
          flash('需求类待办要填到期时间', 'error')
          return
        }
        const data = await act('/todo/create', {
          title,
          category: composer.category,
          priority: priorityId(composer.priority),
          hours: composer.hours === '' ? 0 : Number(composer.hours),
          due: composer.due,
          projectId: composer.projectId,
        }, '已添加待办')
        if (data) setComposer(current => ({ ...current, title: '', hours: '', due: '' }))
      }

      const toggleTodo = todo => act('/todo/update', { id: todo.id, done: !todo.done })

      const startEdit = todo => setEditor({
        id: todo.id,
        draft: {
          title: todo.title,
          note: todo.note || '',
          link: todo.link || '',
          category: todo.category || 'maintenance',
          priority: priorityId(todo.priority),
          hours: todo.hours ? String(todo.hours) : '',
          due: todo.due || '',
          projectId: todo.projectId || '',
        },
      })

      const saveEdit = async () => {
        if (!editor) return
        const draft = editor.draft
        if (draft.category === 'requirement') {
          if (!(Number(draft.hours) > 0)) {
            flash('需求类待办要填工时（小时）', 'error')
            return
          }
          if (!draft.due) {
            flash('需求类待办要填到期时间', 'error')
            return
          }
        }
        const data = await act('/todo/update', {
          id: editor.id,
          ...draft,
          link: String(draft.link || '').trim(),
          hours: draft.hours === '' ? 0 : Number(draft.hours),
        }, '已保存')
        if (data) setEditor(null)
      }

      const requestDelete = (kind, id) => {
        const key = kind + ':' + id
        if (armed === key) {
          setArmed('')
          if (kind === 'todo') {
            act('/todo/remove', { id }, '已删除待办')
          } else {
            act('/project/remove', { id }, '已删除项目')
          }
          return
        }
        setArmed(key)
        flash(kind === 'todo' ? '再点一次即可删除这条待办' : '再点一次即可删除这个项目', 'warn')
      }

      const openCreateProject = () => setDialog({
        mode: 'create',
        pane: 'info',
        draft: {
          id: '',
          name: '',
          description: '',
          note: '',
          status: 'active',
          manager: '',
          code: '',
          amount: '',
          kickoff: '',
          kickoffMail: '',
          shortName: '',
          workspaces: [],
          resources: [],
        },
      })

      const openEditProject = (project, pane = 'info') => setDialog({
        mode: 'edit',
        pane,
        draft: {
          id: project.id,
          name: project.name,
          shortName: project.shortName || '',
          description: project.description,
          note: project.note || '',
          status: project.status,
          manager: project.manager || '',
          code: project.code || '',
          amount: project.amount ? String(project.amount) : '',
          kickoff: project.kickoff || '',
          kickoffMail: project.kickoffMail || '',
          workspaces: project.workspaces.map(item => ({ id: item.id, title: item.title, path: item.path })),
          resources: (project.resources || []).map(item => ({ ...item })),
        },
      })

      const saveProject = async () => {
        if (!dialog) return
        const draft = dialog.draft
        if (!draft.name.trim()) return
        const payload = {
          name: draft.name,
          shortName: draft.shortName,
          description: draft.description,
          note: draft.note || '',
          status: draft.status,
          manager: draft.manager,
          code: draft.code,
          amount: draft.amount,
          kickoff: draft.kickoff,
          kickoffMail: draft.kickoffMail,
          workspaces: draft.workspaces,
          resources: draft.resources,
        }
        const data = dialog.mode === 'edit'
          ? await act('/project/update', { id: draft.id, ...payload }, '项目已更新')
          : await act('/project/create', payload, '项目已创建')
        if (data) setDialog(null)
      }

      const addTodoForProject = project => {
        setComposer(current => ({ ...current, projectId: project.id }))
        setTab('todos')
        setFilter('open')
        window.setTimeout(() => titleRef.current?.focus(), 0)
      }

      // 从项目卡片跳到待办：带着这个项目的筛选过去，顺手清掉搜索词，
      // 否则旧的搜索词会让列表看起来是空的。
      const openProjectTodos = project => {
        setProjectFilter(project.id)
        setFilter('open')
        setQuery('')
        setTab('todos')
      }

      // 项目名点一下就复制：名字通常要贴到邮件、文档、聊天里，比点进编辑框选省事。
      const copyProjectName = useCallback(async value => {
        const text = String(value || '')
        if (!text) return
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text)
          } else {
            // 非安全上下文里没有 clipboard API，退回到 execCommand。
            const holder = document.createElement('textarea')
            holder.value = text
            holder.setAttribute('readonly', '')
            holder.style.position = 'fixed'
            holder.style.opacity = '0'
            document.body.appendChild(holder)
            holder.select()
            const ok = document.execCommand('copy')
            holder.remove()
            if (!ok) throw new Error('execCommand failed')
          }
          flash('已复制项目名称')
        } catch {
          flash('复制失败，请手动选中复制', 'warn')
        }
      }, [flash])

      // 立项邮件交给系统默认浏览器/邮件客户端，由后端起进程打开。
      const openExternal = useCallback(async target => {
        if (!target) {
          flash('这条立项邮件不是链接，无法打开', 'warn')
          return
        }
        try {
          await api('/open', { url: target })
          flash('已在浏览器打开')
        } catch (error) {
          flash(error.message || '打开失败', 'warn')
        }
      }, [flash])

      // 待办链接：交给系统默认浏览器打开；拿不准格式就先提示，不去请求后端。
      const openTodoLink = useCallback(async link => {
        const target = openableLink(link)
        if (!target) {
          flash('链接格式不正确，只支持 http、https、mailto 地址', 'warn')
          return
        }
        await openExternal(target)
      }, [flash, openExternal])

      const openTagMenu = (todo, x, y) => {
        setPriorityMenu(null)
        setOrderMenu(null)
        setTagMenu({ todoId: todo.id, x, y })
      }

      // 优先级菜单贴着那颗 chip 往下挂。用视口坐标（position: fixed 层），
      // 比让它跟随卡片流式布局简单，卡片滚走时菜单也不会被裁掉。
      const openPriorityMenu = (todo, event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        setOrderMenu(null)
        setPriorityMenu({ todoId: todo.id, x: rect.left, y: rect.bottom + 4 })
      }

      const openOrderMenu = (todo, event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        setPriorityMenu(null)
        setOrderMenu({ todoId: todo.id, x: rect.left, y: rect.bottom + 6 })
      }

      useEffect(() => {
        if (!orderMenu) return undefined
        const onKey = event => {
          if (event.key === 'Escape') setOrderMenu(null)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [orderMenu])

      // 菜单点外部或按 Esc 关掉；不挂文档级 click 监听是为了不误伤卡片本身的点击。
      useEffect(() => {
        if (!tagMenu) return undefined
        const onKey = event => {
          if (event.key === 'Escape') setTagMenu(null)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [tagMenu])

      useEffect(() => {
        if (!priorityMenu) return undefined
        const onKey = event => {
          if (event.key === 'Escape') setPriorityMenu(null)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [priorityMenu])

      // 选完就提交并关菜单：这是单选不是多选，留着反而挡视线。
      const setTodoPriority = async (todoId, priority) => {
        setPriorityMenu(null)
        const next = priorityId(priority)
        const live = todos.find(item => item.id === todoId)
        if (live && priorityId(live.priority) === next) return
        await act('/todo/update', { id: todoId, priority: next }, '优先级已改为' + PRIORITY_LABEL[next])
      }

      // 调整 P1 优先序号：选第几位就插到第几位，后端会把其余 P1 顺延成连续的 1..N。
      const setTodoP1Order = async (todoId, position) => {
        setOrderMenu(null)
        const live = todos.find(item => item.id === todoId)
        if (live && Number(live.p1Order) === position) return
        await act('/todo/update', { id: todoId, p1Order: position }, 'P1 优先序号已改为第 ' + position + ' 位')
      }

      // 勾一个标签就提交一次：菜单不关，可以连着点好几个。
      const toggleTodoTag = async (todo, tag) => {
        const live = todos.find(item => item.id === todo.id) || todo
        const current = live.tags || []
        const next = current.includes(tag.id)
          ? current.filter(id => id !== tag.id)
          : [...current, tag.id]
        await act('/todo/update', { id: live.id, tags: next })
      }

      const createTag = payload => act('/tag/create', payload, '标签已添加')
      const updateTag = payload => act('/tag/update', payload, '标签已更新')
      const removeTag = tag => act('/tag/remove', { id: tag.id }, '标签已删除')

      const settings = state?.settings ?? null
      const sync = state?.sync ?? null

      const saveSettings = async draft => {
        if (pendingRef.current) return false
        pendingRef.current = 'settings'
        setPending('settings')
        setBusy(true)
        try {
          const data = await api('/settings/save', draft)
          setState(data)
          setError('')
          if (data?.sync && data.sync.ok === false) {
            flash('已切到 Git 仓库，但首次同步失败：' + data.sync.message, 'warn')
          } else if (data?.sync) {
            flash('已切到 Git 仓库：' + data.sync.message)
          } else {
            flash('已切回本地文件存储')
          }
          if (data?.migration?.backup) {
            window.setTimeout(() => flash('旧数据已备份到 ' + data.migration.backup, 'warn'), 200)
          }
          return true
        } catch (saveError) {
          setError(saveError.message)
          flash(saveError.message, 'error')
          return false
        } finally {
          pendingRef.current = ''
          setPending('')
          setBusy(false)
        }
      }

      const testGit = draft => api('/settings/test', draft)

      const syncNow = async () => {
        if (pendingRef.current) return null
        pendingRef.current = 'sync'
        setPending('sync')
        setBusy(true)
        try {
          const data = await api('/sync', {})
          setState(data)
          const result = data?.sync
          if (result) {
            flash(result.ok ? 'Git 同步：' + result.message : 'Git 同步失败：' + result.message, result.ok ? 'ok' : 'error')
          }
          return data
        } catch (syncError) {
          flash(syncError.message, 'error')
          return null
        } finally {
          pendingRef.current = ''
          setPending('')
          setBusy(false)
        }
      }

      const openCount = stats.openTodos ?? todos.filter(todo => !todo.done).length
      const projectCount = stats.projects ?? projects.length

      // 工时只在需求类待办上有意义，单独算一份：待做 / 已完成 / 逾期。
      const reqStats = useMemo(() => {
        const sum = list => list.reduce((total, todo) => total + (Number(todo.hours) > 0 ? Number(todo.hours) : 0), 0)
        const requirements = todos.filter(todo => todo.category === 'requirement')
        const open = requirements.filter(todo => !todo.done)
        const done = requirements.filter(todo => todo.done)
        const overdue = open.filter(todo => todo.due && todo.due < todayKey())
        const openHours = sum(open)
        const doneHours = sum(done)
        return {
          openHours,
          doneHours,
          overdueHours: sum(overdue),
          totalHours: openHours + doneHours,
          openCount: open.length,
          doneCount: done.length,
          overdueCount: overdue.length,
          totalCount: requirements.length,
          percent: openHours + doneHours > 0 ? Math.round((doneHours / (openHours + doneHours)) * 100) : 0,
        }
      }, [todos])

      const categoryCounts = useMemo(() => {
        const map = {}
        todos.forEach(todo => {
          const key = CATEGORY_ORDER.includes(todo.category) ? todo.category : 'maintenance'
          if (!map[key]) map[key] = { open: 0, total: 0 }
          map[key].total += 1
          if (!todo.done) map[key].open += 1
        })
        return map
      }, [todos])

      // 项目筛选用一排 chip：比下拉少一次点击，也能直接看到每个项目还剩几条。
      const projectFilterOptions = useMemo(() => {
        const openOf = projectId => todos.filter(todo => {
          if (todo.done) return false
          return projectId === 'none' ? !todo.projectId : todo.projectId === projectId
        }).length
        const unlinked = openOf('none')
        return [
          { id: '', label: '全部项目', count: openCount },
          ...(unlinked > 0 ? [{ id: 'none', label: '未关联项目', count: unlinked }] : []),
          ...projects.map(project => ({ id: project.id, label: project.name, count: openOf(project.id) })),
        ]
      }, [todos, projects, openCount])

      const activeProjectFilter = projectFilterOptions.find(item => item.id === projectFilter) || null

      // 项目被删掉后筛选条件会指向不存在的 id，列表会莫名其妙的空，这里兜回来。
      useEffect(() => {
        if (!state || !projectFilter) return
        if (projectFilter === 'none') return
        if (projects.some(project => project.id === projectFilter)) return
        setProjectFilter('')
      }, [state, projectFilter, projects])
      const subtitle = [
        openCount + ' 条待办未完成',
        (stats.activeProjects ?? 0) + ' 个项目进行中',
        (stats.overdue ?? 0) > 0 ? (stats.overdue + ' 条已逾期') : '',
      ].filter(Boolean).join(' · ')

      const statsStrip = h('div', { className: 'wb-stats' },
        h('button', { className: 'wb-stat tone-ink', onClick: () => { setTab('todos'); setFilter('open') } },
          h('b', null, openCount), h('span', null, '未完成')),
        h('button', {
          className: 'wb-stat tone-warn' + ((stats.dueToday ?? 0) > 0 ? ' lit' : ''),
          title: (stats.p1ExtraToday ?? 0) > 0
            ? '今天到期 ' + (stats.dueTodayNatural ?? 0) + ' 条，另有 ' + stats.p1ExtraToday + ' 条未完成的 P1 计入'
            : '今天到期 ' + (stats.dueTodayNatural ?? 0) + ' 条',
          onClick: () => { setTab('todos'); setFilter('open') },
        }, h('b', null, stats.dueToday ?? 0), h('span', null, '今天到期')),
        h('button', {
          className: 'wb-stat tone-ok' + ((stats.doneToday ?? 0) > 0 ? ' lit' : ''),
          title: '今天已完成 ' + (stats.doneToday ?? 0) + ' 条',
          onClick: () => { setTab('todos'); setFilter('all') },
        }, h('b', null, stats.doneToday ?? 0), h('span', null, '今日完成')),
        h('button', {
          className: 'wb-stat tone-danger' + ((stats.overdue ?? 0) > 0 ? ' lit' : ''),
          onClick: () => { setTab('todos'); setFilter('open') },
        }, h('b', null, stats.overdue ?? 0), h('span', null, '逾期')),
        h('button', {
          className: 'wb-stat tone-accent' + (reqStats.openHours > 0 ? '' : ' dim'),
          title: reqStats.openCount + ' 条未完成需求，合计 ' + reqStats.openHours + ' 小时',
          onClick: () => { setTab('todos'); setFilter('open'); setCategoryFilter('requirement') },
        },
        h(Icon, { name: 'chart', size: 12 }),
        h('b', null, reqStats.openHours + 'h'), h('span', null, '待做工时')),
        h('button', { className: 'wb-stat tone-violet', onClick: () => setTab('projects') },
          h('b', null, projectCount), h('span', null, '项目')),
        h('button', { className: 'wb-stat tone-teal', onClick: () => setTab('projects') },
          h('b', null, stats.linkedProjects ?? 0), h('span', null, '已关联工作区')),
        h('span', { className: 'wb-stat-spacer' }),
        settings?.mode === 'git'
          ? h('button', {
            className: 'wb-stat sync'
              + (sync && sync.ok === false && !sync.pending ? ' danger' : '')
              + (sync?.pending ? ' pending' : ''),
            onClick: () => setSettingsOpen(true),
            title: sync
              ? (sync.pending
                ? (sync.pendingCount > 1 ? sync.pendingCount + ' 处改动' : '1 处改动')
                + ' 还没提交，' + (sync.nextSyncAt ? '预计 ' + clockTime(sync.nextSyncAt) + ' 自动同步' : '稍后自动同步')
                + '\n点这里可以立刻同步'
                : sync.message)
              : '数据存在 Git 仓库里',
          },
          h(Icon, { name: 'branch', size: 12 }),
          h('span', null, sync
            ? (sync.pending
              ? (sync.syncMode === 'immediate' ? '同步中' : '待同步' + (sync.pendingCount > 1 ? ' ' + sync.pendingCount : ''))
              : (sync.ok === false ? '同步失败' : (sync.pushed ? '已推送' : '已提交')))
            : 'Git 仓库'))
          : null,
        h('button', { className: 'wb-stat refresh', onClick: () => setSettingsOpen(true), title: '数据存储设置' },
          h(Icon, { name: 'settings', size: 13 }), h('span', null, '设置')),
        h('button', { className: 'wb-stat refresh', onClick: () => load(false), disabled: busy, title: '重新读取数据' },
          h(Icon, { name: 'refresh', size: 13 }), h('span', null, busy ? '同步中' : '刷新')))

      const composerBar = h('div', { className: 'wb-composer' },
        h('input', {
          ref: titleRef,
          className: 'wb-input wb-composer-title',
          value: composer.title,
          placeholder: '记一条待办，回车保存…',
          onChange: event => setComposer(current => ({ ...current, title: event.target.value })),
          onKeyDown: event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addTodo()
            }
          },
        }),
        h('div', { className: 'wb-composer-row' },
          h('select', {
            className: 'wb-input wb-select wb-select-cat',
            value: composer.category,
            title: '类型：需求 / BUG / 日常维护',
            onChange: event => setComposer(current => ({ ...current, category: event.target.value })),
          }, CATEGORY_ORDER.map(id => h('option', { key: id, value: id }, CATEGORY_LABEL[id]))),
          h('select', {
            className: 'wb-input wb-select wb-select-pri',
            value: priorityId(composer.priority),
            title: '优先级（P1 最高 … P10 最低）',
            onChange: event => setComposer(current => ({ ...current, priority: event.target.value })),
          }, PRIORITY_ORDER.map(id => h('option', { key: id, value: id },
            PRIORITY_LABEL[id] + ' ' + PRIORITY_NAME[id]))),
          h('input', {
            className: 'wb-input wb-date' + (composer.category === 'requirement' && !composer.due ? ' need' : ''),
            type: 'date',
            value: composer.due,
            title: composer.category === 'requirement' ? '到期时间（需求必填）' : '截止日期',
            onChange: event => setComposer(current => ({ ...current, due: event.target.value })),
          }),
          composer.category === 'requirement'
            ? h('input', {
              className: 'wb-input wb-hours',
              type: 'number',
              min: '0.5',
              step: '0.5',
              value: composer.hours,
              placeholder: '工时 h',
              title: '工时，单位小时（需求必填）',
              onChange: event => setComposer(current => ({ ...current, hours: event.target.value })),
            })
            : null,
          h('select', {
            className: 'wb-input wb-select wb-select-wide',
            value: composer.projectId,
            title: '所属项目',
            onChange: event => setComposer(current => ({ ...current, projectId: event.target.value })),
          },
          h('option', { value: '' }, '不关联项目'),
          projects.map(project => h('option', { key: project.id, value: project.id }, project.name))),
          h('button', {
            className: 'wb-btn wb-btn-primary' + (pending === '/todo/create' ? ' is-pending' : ''),
            onClick: addTodo,
            title: composer.category === 'requirement' ? '需求需要工时和到期时间' : '添加待办',
            disabled: busy || !composer.title.trim() || (composer.category === 'requirement' && (!(Number(composer.hours) > 0) || !composer.due)),
          }, pending === '/todo/create' ? h(Spinner, null) : h(Icon, { name: 'plus', size: 14 }), pending === '/todo/create' ? '添加中…' : '添加')),
        composer.category === 'requirement' && (!(Number(composer.hours) > 0) || !composer.due)
          ? h('p', { className: 'wb-compose-hint' }, '需求类待办需要同时填写工时和到期时间，填完才能保存。')
          : null)

      // 右侧轮动卡：按创建时间把未完成的待办一排三条滚着翻，免得老任务一直沉在底下。
      // 鼠标悬停即暂停——盯着某几条看的时候不该被换掉。
      const spotOverdue = todo => Boolean(todo.due && todo.due < todayKey())
      const spotCard = h('div', {
        className: 'wb-spot' + (spotTotal ? '' : ' empty') + (spotPaused ? ' paused' : ''),
        onMouseEnter: () => setSpotPaused(true),
        onMouseLeave: () => setSpotPaused(false),
      },
      h('div', { className: 'wb-spot-head' },
        h('span', { className: 'wb-spot-label' }, h(Icon, { name: 'clock', size: 12 }), '未完成轮动'),
        h('span', {
          className: 'wb-spot-count',
          title: '第 ' + (spotTotal ? spotStart + 1 : 0) + ' 条起，共 ' + spotTotal + ' 条未完成',
        }, spotTotal ? (spotStart + 1) + '–' + spotEnd + ' / ' + spotTotal : '0 条'),
        spotTotal > 1
          ? h('div', { className: 'wb-spot-nav' },
            h('button', {
              className: 'wb-icon-btn tiny',
              title: '往上滚一条',
              onClick: () => stepSpot(-1),
            }, h(Icon, { name: 'chevronLeft', size: 12 })),
            h('button', {
              className: 'wb-icon-btn tiny',
              title: spotPaused ? '继续滚动' : '暂停滚动',
              onClick: () => setSpotPaused(!spotPaused),
            }, h(Icon, { name: spotPaused ? 'play' : 'pause', size: 11 })),
            h('button', {
              className: 'wb-icon-btn tiny',
              title: '往下滚一条',
              onClick: () => stepSpot(1),
            }, h(Icon, { name: 'chevron', size: 12 })))
          : null),
      spotTotal
        // key 挂在整列上：换一组就重挂载，滑入动画从头播，看着像列表往上走。
        ? h('div', { className: 'wb-spot-rows', key: spotStart },
          spotRows.map(todo => {
            const project = todo.projectId ? projectMap.get(todo.projectId) : null
            const overdue = spotOverdue(todo)
            return h('button', {
              key: todo.id,
              className: 'wb-spot-row' + (overdue ? ' overdue' : ''),
              title: [
                todo.title,
                project ? '项目：' + project.name : '未关联项目',
                todo.due ? '到期：' + todo.due + '（' + dueLabel(todo.due) + '）' : '未设到期日',
                ageLabel(todo.createdAt),
              ].join('\n'),
              onClick: () => jumpToTodo(todo),
            },
            h('span', { className: 'wb-spot-dot cat-' + (todo.category || 'maintenance') }),
            h('span', { className: 'wb-spot-row-title' }, todo.title),
            h('span', { className: 'wb-spot-row-due' + (overdue ? ' danger' : '') },
              todo.due ? dueLabel(todo.due) : '无到期'))
          }))
        : h('div', { className: 'wb-spot-none' },
          h(Icon, { name: 'check', size: 14 }), '没有未完成的了，歇一会儿。'),
      // 进度条用 key 跟光标绑定：换一条就从头走，暂停则停在原地。
      h('div', { className: 'wb-spot-bar' },
        spotTotal > 1
          ? h('i', {
            key: spotStart,
            style: { animationPlayState: spotPaused ? 'paused' : 'running' },
          })
          : null))

      // 未完成 P1 的优先队列：序号由后端保持连续的 1..N，这里只按序号排出来给菜单用。
      const p1Queue = todos
        .filter(todo => !todo.done && priorityId(todo.priority) === 'p1')
        .slice()
        .sort((left, right) => (Number(left.p1Order) || 0) - (Number(right.p1Order) || 0))

      const todoRow = todo => {
        const overdue = !todo.done && todo.due && todo.due < todayKey()
        const age = handleDays(todo)
        const tier = ageTier(age)
        const project = todo.projectId ? projectMap.get(todo.projectId) : null
        const armedRow = armed === 'todo:' + todo.id
        const p1Order = !todo.done && priorityId(todo.priority) === 'p1' && Number(todo.p1Order) > 0
          ? Number(todo.p1Order)
          : 0

        if (editor && editor.id === todo.id) {
          return h('div', { key: todo.id, className: 'wb-todo wb-todo-editing' },
            h(TodoEditor, {
              draft: editor.draft,
              projects,
              saving: pending === '/todo/update',
              onChange: draft => setEditor({ id: todo.id, draft }),
              onSave: saveEdit,
              onCancel: () => setEditor(null),
            }))
        }

        return h('div', {
          key: todo.id,
          // 轮动面板点进来时要靠这个找到具体那张卡，别用下标（筛选一变就对不上）。
          'data-todo-id': todo.id,
          className: 'wb-todo wb-card cat-' + (todo.category || 'maintenance')
            + (todo.done ? ' done' : '') + (overdue ? ' overdue' : ''),
          // 右键弹标签菜单：标签是「走到哪一步」，改动比编辑整条待办频繁得多，
          // 让它比进编辑框少两步。
          onContextMenu: event => {
            event.preventDefault()
            if (busy) return
            openTagMenu(todo, event.clientX, event.clientY)
          },
        },
        h('div', { className: 'wb-todo-top' },
          h('button', {
            className: 'wb-check' + (todo.done ? ' on' : ''),
            title: todo.done ? '标为未完成' : '标为已完成',
            'aria-label': todo.done ? '标为未完成' : '标为已完成',
            disabled: busy,
            onClick: () => toggleTodo(todo),
          }, todo.done ? h(Icon, { name: 'check', size: 12 }) : null),
          h('div', {
            className: 'wb-todo-title',
            title: '点击编辑',
            onClick: () => startEdit(todo),
          }, todo.title),
          project
            ? (() => {
              const appearance = projectBadgeMap.get(project.id) || projectBadgeAppearance(0)
              return h('span', {
                className: 'wb-proj-badge ' + appearance.className,
                style: appearance.style || undefined,
                title: '所属项目：' + project.name + '（' + projectShortName(project) + '）',
              }, projectShortName(project))
            })()
            : null,
          h('div', { className: 'wb-row-actions wb-todo-actions' },
            h('button', { className: 'wb-icon-btn', title: '编辑', onClick: () => startEdit(todo) },
              h(Icon, { name: 'edit', size: 14 })),
            h('button', {
              className: 'wb-icon-btn' + (armedRow ? ' danger' : ''),
              title: armedRow ? '再点一次确认删除' : '删除',
              disabled: busy,
              onClick: () => requestDelete('todo', todo.id),
            }, h(Icon, { name: armedRow ? 'alert' : 'trash', size: 14 })))),
        h('div', { className: 'wb-todo-main' },
          (todo.tags || []).length > 0
            ? h('div', { className: 'wb-tags' }, (todo.tags || []).map(id => tagMap.get(id)).filter(Boolean).map(tag => h('span', {
              key: tag.id,
              className: 'wb-tag tag-' + tag.color,
              title: '标签：' + tag.name,
            }, tag.name)))
            : null,
          todo.note ? h('p', { className: 'wb-todo-note' }, todo.note) : null,
          h('div', { className: 'wb-meta' },
            h('span', { className: 'wb-chip wb-cat ' + (todo.category || 'maintenance') },
              CATEGORY_SHORT[todo.category] || '维护'),
            // 优先级点一下就地改：十档之间的切换远比进编辑框频繁。
            // P1 未完成待办在优先级 chip 头上挂一个序号圆点，点击可调顺序。
            h('span', { className: 'wb-priority-wrap' },
              p1Order
                ? h('button', {
                  className: 'wb-p1-order' + (orderMenu && orderMenu.todoId === todo.id ? ' open' : ''),
                  title: 'P1 优先序号：第 ' + p1Order + ' 位（点击调整，1 最先处理）',
                  'aria-label': 'P1 优先序号第 ' + p1Order + ' 位，点击调整',
                  'aria-haspopup': 'menu',
                  disabled: busy,
                  onClick: event => {
                    event.stopPropagation()
                    openOrderMenu(todo, event)
                  },
                }, String(p1Order))
                : null,
              h('button', {
                className: 'wb-chip wb-priority wb-chip-btn ' + priorityId(todo.priority)
                  + (p1Order ? ' has-order' : '')
                  + (priorityMenu && priorityMenu.todoId === todo.id ? ' open' : ''),
                title: '点击改优先级（当前 ' + PRIORITY_LABEL[priorityId(todo.priority)]
                  + ' ' + PRIORITY_NAME[priorityId(todo.priority)] + '）',
                'aria-haspopup': 'menu',
                disabled: busy,
                onClick: event => openPriorityMenu(todo, event),
              }, '优先级 ' + PRIORITY_LABEL[priorityId(todo.priority)],
              h(Icon, { name: 'chevron', size: 10, className: 'wb-chip-caret' }))),
            todo.link
              ? h('button', {
                className: 'wb-chip wb-chip-link wb-chip-btn wb-todo-link',
                title: '在浏览器打开：' + todo.link,
                disabled: busy,
                onClick: () => openTodoLink(todo.link),
              }, h(Icon, { name: 'link', size: 11 }), '链接', h(Icon, { name: 'external', size: 10 }))
              : null,
            todo.category === 'requirement' && todo.hours > 0
              ? h('span', { className: 'wb-chip wb-hours-chip' }, todo.hours + 'h')
              : null,
            // 已完成的事再喊「逾期」没有意义，改回显示原定日期。
            todo.due ? h('span', { className: 'wb-chip' + (overdue ? ' danger' : '') },
              h(Icon, { name: 'calendar', size: 11 }),
              todo.done
                ? String(todo.due).slice(5).replace('-', '/') + ' 到期'
                : dueLabel(todo.due)) : null,
            // 处理时长：从创建算到完成/现在；超过 3 / 7 / 15 / 30 天升级标记。
            age === null ? null : h('span', {
              className: 'wb-chip wb-age-chip' + (tier ? ' marked ' + tier.key : ''),
              title: todo.done
                ? '处理时长：' + shortTime(todo.createdAt) + ' 创建 → ' + shortTime(todo.doneAt)
                  + ' 完成，共 ' + age + ' 天' + (tier ? '（' + tier.label + '）' : '')
                : '处理时长：' + shortTime(todo.createdAt) + ' 创建至今 ' + age + ' 天'
                  + (tier ? '（' + tier.label + '）' : ''),
            },
            h(Icon, { name: tier ? 'alert' : 'clock', size: 11 }),
            '处理 ' + (age === 0 ? '不足 1 天' : age + ' 天') + (tier ? ' · ' + tier.label : '')),
            // 完成时间记在数据里，卡片上直接给出来：周报的对账口径就是它。
            todo.done
              ? h('span', {
                className: 'wb-chip wb-done-chip',
                title: todo.doneAt ? '完成于 ' + clockTime(todo.doneAt) : '这条待办没有记录完成时间（老数据）',
              },
              h(Icon, { name: 'check', size: 11 }),
              todo.doneAt ? shortTime(todo.doneAt) + ' ' + clockTime(todo.doneAt).slice(0, 5) + ' 完成' : '完成时间未记录')
              : null),
          // 项目单独一行：chips 挤在一行时标题容易被压得只剩两个字。
          project
            ? h('button', {
              className: 'wb-todo-project',
              title: '只看「' + project.name + '」的待办',
              onClick: () => { setProjectFilter(project.id); setFilter('open') },
            },
            h(Icon, { name: 'folder', size: 11 }),
            h('span', { className: 'wb-todo-project-text' }, project.name))
            : null))
      }

      // 只有真的存在项目（或未关联待办）时才占一行，否则纯粹是噪声。
      const projectFilterBar = projectFilterOptions.length <= 1
        ? null
        : h('div', { className: 'wb-pfilter wb-pfilter-proj' },
          h('span', { className: 'wb-pfilter-label' }, h(Icon, { name: 'folder', size: 12 }), '项目'),
          h('div', { className: 'wb-pfilter-list' }, projectFilterOptions.map(item => h('button', {
            key: item.id || 'all',
            className: 'wb-pfilter-chip' + (projectFilter === item.id ? ' on' : ''),
            title: item.label + '：' + item.count + ' 条未完成',
            onClick: () => setProjectFilter(item.id),
          },
          h('span', { className: 'wb-pfilter-text' }, item.label),
          item.count > 0 ? h('b', null, item.count) : null))))

      // 类型筛选和工时统计是同一件事的两面：先按类型收窄，再点工时看待做多少。
      const categoryFilterBar = todos.length === 0
        ? null
        : h('div', { className: 'wb-pfilter wb-pfilter-cat' },
          h('span', { className: 'wb-pfilter-label' }, h(Icon, { name: 'tag', size: 12 }), '类型'),
          h('div', { className: 'wb-pfilter-list' },
            h('button', {
              className: 'wb-pfilter-chip' + (categoryFilter === '' ? ' on' : ''),
              title: '不按类型筛选',
              onClick: () => setCategoryFilter(''),
            }, h('span', { className: 'wb-pfilter-text' }, '全部类型')),
            CATEGORY_ORDER.map(id => {
              const bucket = categoryCounts[id] || { open: 0, total: 0 }
              return h('button', {
                key: id,
                className: 'wb-pfilter-chip cat-' + id + (categoryFilter === id ? ' on' : ''),
                title: CATEGORY_LABEL[id] + '：' + bucket.open + ' 条未完成（共 ' + bucket.total + ' 条）',
                onClick: () => setCategoryFilter(categoryFilter === id ? '' : id),
              },
              h('i', { className: 'wb-pfilter-dot' }),
              h('span', { className: 'wb-pfilter-text' }, CATEGORY_LABEL[id]),
              bucket.open > 0 ? h('b', null, bucket.open) : null,
              id === 'requirement' && reqStats.openHours > 0
                ? h('span', { className: 'wb-pfilter-hours' }, reqStats.openHours + 'h')
                : null)
            })))

      const filterBar = projectFilterBar || categoryFilterBar
        ? h('div', { className: 'wb-filters' }, categoryFilterBar, projectFilterBar)
        : null

      // 需求工时：待做 / 已完成 / 逾期三格，外加一条完成占比。
      const hoursCell = (kind, label, hours, count, onClick) => {
        const tag = onClick ? 'button' : 'div'
        return h(tag, {
          className: 'wb-hours-cell ' + kind + (count === 0 ? ' zero' : ''),
          ...(onClick ? { type: 'button', onClick, title: label + '：' + count + ' 条需求，共 ' + hours + ' 小时' } : {}),
        },
        h('span', { className: 'wb-hours-cell-label' }, label),
        h('b', null, hours + 'h'),
        h('em', null, count + ' 条'))
      }

      const hoursPanel = reqStats.totalCount === 0
        ? null
        : h('div', { className: 'wb-hours-panel' },
          h('div', { className: 'wb-hours-head' },
            h(Icon, { name: 'chart', size: 12 }),
            h('span', { className: 'wb-hours-title' }, '需求工时'),
            h('span', { className: 'wb-hours-sub' }, reqStats.totalCount + ' 条需求 · ' + reqStats.totalHours + 'h 合计'),
            h('span', { className: 'wb-stat-spacer' }),
            h('span', { className: 'wb-hours-percent' }, reqStats.percent + '% 已完成')),
          h('div', { className: 'wb-hours-body' },
            hoursCell('open', '待做', reqStats.openHours, reqStats.openCount,
              () => { setFilter('open'); setCategoryFilter('requirement') }),
            hoursCell('done', '已完成', reqStats.doneHours, reqStats.doneCount,
              () => { setFilter('done'); setCategoryFilter('requirement') }),
            hoursCell('overdue', '逾期', reqStats.overdueHours, reqStats.overdueCount)),
          h('div', { className: 'wb-hours-bar' },
            h('div', { className: 'wb-hours-bar-fill', style: { width: reqStats.percent + '%' } })))

      const todoList = visibleTodos.length === 0
        ? h(Empty, {
          icon: 'inbox',
          title: filter === 'done' ? '还没有完成的待办' : (needle ? '没有匹配的待办' : '待办清单是空的'),
          hint: filter === 'open' && !needle ? '在上面输入一条待办，回车即可保存。' : '换个筛选条件或搜索词试试。',
        })
        : h('div', { className: 'wb-list' }, visibleTodos.map(todoRow))

      const projectList = visibleProjects.length === 0
        ? h(Empty, {
          icon: 'folder',
          title: projects.length === 0 ? '还没有项目' : '没有匹配的项目',
          hint: projects.length === 0 ? '新建一个项目，并把它关联到 DSH 工作区。' : '换个状态或搜索词试试。',
        })
        : h('div', { className: 'wb-projects' }, visibleProjects.map(project => h(ProjectCard, {
          key: project.id,
          project,
          armed: armed === 'project:' + project.id,
          busy,
          onEdit: (item, pane) => openEditProject(item, pane),
          onDelete: item => requestDelete('project', item.id),
          onAddTodo: addTodoForProject,
          onOpenTodos: openProjectTodos,
          onCopyName: copyProjectName,
          onOpenLink: openExternal,
        })))

      const tabButton = (id, label, count) => h('button', {
        className: 'wb-tab' + (tab === id ? ' on' : ''),
        onClick: () => setTab(id),
      }, label, h('span', { className: 'wb-tab-count' }, count))

      const footer = h('div', { className: 'wb-footer' },
        h(Icon, { name: settings?.mode === 'git' ? 'branch' : 'note', size: 12 }),
        h('span', null, settings?.mode === 'git'
          ? '数据保存在 Git 仓库 ' + (state?.dataPath || '') + (sync?.ok === false ? '（上次同步失败）' : '')
          : '数据保存在 ' + (state?.dataPath || '本机') + '，只在本机读写。'))

      const menuTodo = tagMenu ? todos.find(todo => todo.id === tagMenu.todoId) || null : null

      // 右键菜单：一列标签 + 维护入口。高度估着算，够把菜单往回收进视口。
      const tagMenuNode = menuTodo
        ? h('div', {
          className: 'wb-menu-layer',
          onMouseDown: event => {
            if (event.target === event.currentTarget) setTagMenu(null)
          },
          onContextMenu: event => event.preventDefault(),
        },
        h('div', {
          className: 'wb-menu',
          role: 'menu',
          'aria-label': '给这条待办加标签',
          style: {
            left: Math.max(8, Math.min(tagMenu.x, window.innerWidth - 232)) + 'px',
            top: Math.max(8, Math.min(tagMenu.y, window.innerHeight - (110 + tags.length * 32))) + 'px',
          },
        },
        h('div', { className: 'wb-menu-head' }, h(Icon, { name: 'tag', size: 11 }), '标签'),
        tags.length === 0
          ? h('p', { className: 'wb-menu-empty' }, '还没有标签，去下面建一个')
          : tags.map(tag => {
            const on = (menuTodo.tags || []).includes(tag.id)
            return h('button', {
              key: tag.id,
              className: 'wb-menu-item' + (on ? ' on' : ''),
              role: 'menuitemcheckbox',
              'aria-checked': on,
              title: (on ? '取消「' : '加上「') + tag.name + '」',
              onClick: () => toggleTodoTag(menuTodo, tag),
            },
            h('span', { className: 'wb-menu-check' }, on ? h(Icon, { name: 'check', size: 11 }) : null),
            h('i', { className: 'wb-tag-dot tag-' + tag.color }),
            h('span', { className: 'wb-menu-text' }, tag.name))
          }),
        h('div', { className: 'wb-menu-sep' }),
        h('button', {
          className: 'wb-menu-item',
          onClick: () => {
            setTagMenu(null)
            setTagOpen(true)
          },
        }, Icon({ name: 'settings', size: 12 }), h('span', { className: 'wb-menu-text' }, '维护标签…'))))
        : null

      const priorityTodo = priorityMenu ? todos.find(todo => todo.id === priorityMenu.todoId) || null : null

      // 优先级菜单：十个单选项，当前值打勾。高度固定（约 330px），贴着 chip 挂并做视口内收。
      const priorityMenuNode = priorityTodo
        ? h('div', {
          className: 'wb-menu-layer',
          onMouseDown: event => {
            if (event.target === event.currentTarget) setPriorityMenu(null)
          },
        },
        h('div', {
          className: 'wb-menu wb-menu-narrow wb-menu-priority',
          role: 'menu',
          'aria-label': '改这条待办的优先级',
          style: {
            left: Math.max(8, Math.min(priorityMenu.x, window.innerWidth - 212)) + 'px',
            top: Math.max(8, Math.min(priorityMenu.y, window.innerHeight - 336)) + 'px',
          },
        },
        h('div', { className: 'wb-menu-head' }, h(Icon, { name: 'flag', size: 11 }), '优先级'),
        PRIORITY_ORDER.map(id => {
          const on = priorityId(priorityTodo.priority) === id
          return h('button', {
            key: id,
            className: 'wb-menu-item wb-priority-opt ' + id + (on ? ' on' : ''),
            role: 'menuitemradio',
            'aria-checked': on,
            title: '改成 ' + PRIORITY_LABEL[id] + '（' + PRIORITY_NAME[id] + '）',
            onClick: () => setTodoPriority(priorityTodo.id, id),
          },
          h('span', { className: 'wb-menu-check' }, on ? h(Icon, { name: 'check', size: 11 }) : null),
          h('i', { className: 'wb-priority-dot ' + id }),
          h('span', { className: 'wb-menu-text' }, PRIORITY_LABEL[id] + ' ' + PRIORITY_NAME[id]),
          h('span', { className: 'wb-priority-hint' }, PRIORITY_HINT[id]))
        })))
        : null

      const orderTodo = orderMenu ? todos.find(todo => todo.id === orderMenu.todoId) || null : null

      // P1 优先序号菜单：只列 1..N 连续位置，当前位打勾；选完即提交并关闭。
      const orderMenuNode = orderTodo
        ? h('div', {
          className: 'wb-menu-layer',
          onMouseDown: event => {
            if (event.target === event.currentTarget) setOrderMenu(null)
          },
        },
        h('div', {
          className: 'wb-menu wb-menu-narrow wb-menu-order',
          role: 'menu',
          'aria-label': '调整这条 P1 待办的优先序号',
          style: {
            left: Math.max(8, Math.min(orderMenu.x, window.innerWidth - 188)) + 'px',
            top: Math.max(8, Math.min(orderMenu.y, window.innerHeight - 300)) + 'px',
          },
        },
        h('div', { className: 'wb-menu-head' }, h(Icon, { name: 'flag', size: 11 }), 'P1 处理顺序'),
        p1Queue.map((item, index) => {
          const position = index + 1
          const on = Number(orderTodo.p1Order) === position
          return h('button', {
            key: position,
            className: 'wb-menu-item wb-order-opt' + (on ? ' on' : ''),
            role: 'menuitemradio',
            'aria-checked': on,
            title: '调整为第 ' + position + ' 位' + (position === 1 ? '（最先处理）' : ''),
            onClick: () => setTodoP1Order(orderTodo.id, position),
          },
          h('span', { className: 'wb-menu-check' }, on ? h(Icon, { name: 'check', size: 11 }) : null),
          h('span', { className: 'wb-order-num' }, String(position)),
          h('span', { className: 'wb-menu-text' }, '第 ' + position + ' 位' + (position === 1 ? ' · 最先' : '')))
        })))
        : null

      return h('div', { className: 'wb-root' },
        h('header', { className: 'wb-head' },
          h('div', { className: 'wb-head-main' },
            h('h1', null, '工作台'),
            h('p', { className: 'wb-sub' }, subtitle)),
          h('div', { className: 'wb-head-actions' },
            h('button', {
              className: 'wb-btn wb-btn-ghost',
              title: '按本周完成和未完成生成 Markdown 周报',
              onClick: () => setReportOpen(true),
              disabled: Boolean(dialog) || Boolean(settingsOpen) || !state,
            }, h(Icon, { name: 'note', size: 14 }), '导出周报'),
            h('button', {
              className: 'wb-btn wb-btn-primary',
              onClick: openCreateProject,
              disabled: Boolean(dialog) || Boolean(settingsOpen) || busy,
            }, h(Icon, { name: 'plus', size: 14 }), '新建项目'))),

        statsStrip,
        error ? h('div', { className: 'wb-banner' }, h(Icon, { name: 'alert', size: 14 }), h('span', null, error),
          h('button', { className: 'wb-icon-btn', onClick: () => setError(''), title: '关闭' }, h(Icon, { name: 'close', size: 13 }))) : null,

        h('div', { className: 'wb-tabs' },
          tabButton('todos', '待办', openCount),
          tabButton('projects', '项目', projectCount),
          h('div', { className: 'wb-tools' },
            h('div', { className: 'wb-search' },
              h(Icon, { name: 'search', size: 13 }),
              h('input', {
                className: 'wb-search-input',
                value: query,
                placeholder: tab === 'todos' ? '搜索待办' : '搜索项目或工作区路径',
                onChange: event => setQuery(event.target.value),
              }),
              query ? h('button', { className: 'wb-icon-btn', onClick: () => setQuery(''), title: '清除' },
                h(Icon, { name: 'close', size: 12 })) : null),
            tab === 'todos'
              ? h('div', { className: 'wb-seg' },
                FILTERS.map(item => h('button', {
                  key: item.id,
                  className: 'wb-seg-item' + (filter === item.id ? ' on' : ''),
                  onClick: () => setFilter(item.id),
                }, item.label)))
              : h('div', { className: 'wb-seg' },
                [['all', '全部'], ['active', '进行中'], ['paused', '暂停'], ['done', '已完成']].map(item => h('button', {
                  key: item[0],
                  className: 'wb-seg-item' + (projectStatus === item[0] ? ' on' : ''),
                  onClick: () => setProjectStatus(item[0]),
                }, item[1]))))),

        h('div', { className: 'wb-body' },
          !state
            ? h(Empty, { icon: 'clock', title: busy ? '正在读取工作台…' : '还没有读取到数据', hint: error || '' })
            : (tab === 'todos'
              ? h('div', { className: 'wb-pane' },
                h('div', { className: 'wb-top' }, composerBar, spotCard),
                hoursPanel,
                filterBar,
                h('div', { className: 'wb-list-head' },
                  h('span', null, visibleTodos.length + ' 条'),
                  activeProjectFilter && activeProjectFilter.id
                    ? h('button', {
                      className: 'wb-filter-tag',
                      title: '清除项目筛选',
                      onClick: () => setProjectFilter(''),
                    },
                    h(Icon, { name: 'folder', size: 11 }),
                    h('span', { className: 'wb-chip-text' }, activeProjectFilter.label),
                    h(Icon, { name: 'close', size: 11 }))
                    : null,
                  categoryFilter
                    ? h('button', {
                      className: 'wb-filter-tag cat-' + categoryFilter,
                      title: '清除类型筛选',
                      onClick: () => setCategoryFilter(''),
                    },
                    h('span', { className: 'wb-chip-text' }, CATEGORY_LABEL[categoryFilter]),
                    h(Icon, { name: 'close', size: 11 }))
                    : null,
                  h('span', { className: 'wb-stat-spacer' }),
                  h('span', { className: 'wb-hint' }, '右键卡片加标签 · 点标题编辑')),
                todoList)
              : h('div', { className: 'wb-pane' },
                h('div', { className: 'wb-list-head' },
                  h('span', null, visibleProjects.length + ' 个项目'),
                  h('span', { className: 'wb-stat-spacer' }),
                  h('span', { className: 'wb-hint' }, '项目可关联 DSH 工作区')),
                projectList)),
          footer),

        dialog ? h(ProjectDialog, {
          dialog,
          workspaces,
          todos,
          saving: pending === '/project/create' || pending === '/project/update',
          onChange: draft => setDialog({ ...dialog, draft }),
          onSave: saveProject,
          onClose: () => setDialog(null),
          onNotify: flash,
          onOpenLink: openExternal,
        }) : null,

        settingsOpen && settings ? h(SettingsDialog, {
          settings,
          sync,
          busy,
          onSave: saveSettings,
          onTest: testGit,
          onSync: syncNow,
          onClose: () => setSettingsOpen(false),
        }) : null,

        tagOpen ? h(TagDialog, {
          tags,
          busy,
          onCreate: createTag,
          onUpdate: updateTag,
          onRemove: removeTag,
          onClose: () => setTagOpen(false),
        }) : null,

        reportOpen ? h(ReportDialog, {
          report: state?.report,
          // 模板保存后后端返回的是完整视图，直接换掉 state 最省事；
          // 导出只带回 sync，单独合并，别把界面上的其它数据冲掉。
          onState: next => setState(current => (typeof next === 'function' ? next(current) : next)),
          onNotify: flash,
          onClose: () => setReportOpen(false),
        }) : null,

        tagMenuNode,
        priorityMenuNode,
        orderMenuNode,

        toast ? h('div', { className: 'wb-toast ' + toast.tone }, toast.text) : null)
    }

    const css = `
      .wb-root, .wb-root * { box-sizing: border-box; }
      .wb-root {
        --wb-ink: var(--dsw-alias-label-primary, #1f2329);
        --wb-faint: var(--dsw-alias-label-secondary, #646a73);
        --wb-surface: var(--dsw-alias-bg-base, #fff);
        --wb-raised: var(--dsw-alias-bg-layer-1, #fff);
        --wb-sunken: var(--dsw-alias-bg-layer-2, #f6f7f9);
        --wb-line: var(--dsw-alias-border-l1, rgba(31,35,41,.12));
        --wb-line-strong: var(--dsw-alias-border-l2, rgba(31,35,41,.2));
        --wb-accent: var(--dsw-alias-brand-primary, #2563eb);
        --wb-accent-soft: color-mix(in srgb, var(--wb-accent) 12%, transparent);
        --wb-ok: var(--dsw-alias-state-success-primary, #15803d);
        --wb-warn: var(--dsw-alias-state-warn-primary, #b45309);
        --wb-danger: var(--dsw-alias-state-error-primary, #b91c1c);
        /* 只用于统计项和分类点的小面积强调色，不参与正文。 */
        --wb-violet: var(--dsw-alias-state-brand-secondary, #7c5cf0);
        --wb-teal: var(--dsw-alias-state-info-primary, #0d9488);
        --wb-radius: 10px;
        position: relative;
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
        background: var(--wb-surface);
        color: var(--wb-ink);
        font-size: 13px;
        line-height: 1.5;
      }
      /* :where() keeps this reset at the lowest specificity, otherwise it would
         beat .wb-btn-primary / .wb-tab / .wb-check and paint their text and
         icons with the inherited colour (white label on a dark button). */
      :where(.wb-root) button { font: inherit; color: inherit; }
      .wb-side-icon { display: inline-flex; align-items: center; justify-content: center; }

      .wb-head { display: flex; align-items: flex-start; gap: 16px; padding: 18px 22px 14px; }
      .wb-head-main { min-width: 0; }
      .wb-head h1 { margin: 0; font-size: 18px; font-weight: 650; letter-spacing: .2px; }
      .wb-sub { margin: 4px 0 0; color: var(--wb-faint); font-size: 12px; }
      .wb-head-actions { margin-left: auto; display: flex; gap: 8px; align-items: center; }

      .wb-stats { display: flex; align-items: center; gap: 6px; padding: 0 16px 10px; flex-wrap: wrap; }
      .wb-stat {
        display: inline-flex; align-items: baseline; gap: 6px;
        border: 1px solid var(--wb-line); background: var(--wb-sunken);
        border-radius: 999px; padding: 4px 12px; cursor: pointer;
        color: var(--wb-faint); transition: border-color .15s ease, background .15s ease;
      }
      .wb-stat:hover { border-color: var(--wb-line-strong); background: var(--wb-raised); }
      .wb-stat b { font-size: 14px; color: var(--wb-ink); font-variant-numeric: tabular-nums; }
      .wb-stat span { font-size: 12px; }
      /* 每个统计项一个色相：数字上色、底色淡淡地铺一层，扫一眼就能分出是哪一类。 */
      .wb-stat.tone-ink b { color: var(--wb-ink); }
      .wb-stat.tone-accent b, .wb-stat.tone-accent svg { color: var(--wb-accent); }
      .wb-stat.tone-accent { border-color: color-mix(in srgb, var(--wb-accent) 26%, transparent); background: color-mix(in srgb, var(--wb-accent) 8%, transparent); }
      .wb-stat.tone-accent:hover { border-color: color-mix(in srgb, var(--wb-accent) 48%, transparent); }
      .wb-stat.tone-accent.dim { border-color: var(--wb-line); background: var(--wb-sunken); }
      .wb-stat.tone-accent.dim b, .wb-stat.tone-accent.dim svg { color: var(--wb-faint); }
      .wb-stat.tone-warn b { color: var(--wb-warn); }
      .wb-stat.tone-ok b { color: var(--wb-ok); }
      .wb-stat.tone-ok.lit { border-color: color-mix(in srgb, var(--wb-ok) 30%, transparent); background: color-mix(in srgb, var(--wb-ok) 7%, transparent); }
      .wb-stat.tone-warn.lit { border-color: color-mix(in srgb, var(--wb-warn) 30%, transparent); background: color-mix(in srgb, var(--wb-warn) 7%, transparent); }
      .wb-stat.tone-danger b { color: var(--wb-danger); }
      .wb-stat.tone-danger.lit { border-color: color-mix(in srgb, var(--wb-danger) 32%, transparent); background: color-mix(in srgb, var(--wb-danger) 7%, transparent); }
      .wb-stat.tone-violet b { color: var(--wb-violet); }
      .wb-stat.tone-violet { border-color: color-mix(in srgb, var(--wb-violet) 24%, transparent); background: color-mix(in srgb, var(--wb-violet) 7%, transparent); }
      .wb-stat.tone-teal b { color: var(--wb-teal); }
      .wb-stat.tone-teal { border-color: color-mix(in srgb, var(--wb-teal) 24%, transparent); background: color-mix(in srgb, var(--wb-teal) 7%, transparent); }
      .wb-stat.refresh { cursor: pointer; }
      .wb-stat.sync { color: var(--wb-accent); border-color: color-mix(in srgb, var(--wb-accent) 30%, transparent); }
      .wb-stat.sync span { color: var(--wb-accent); }
      .wb-stat.sync.danger, .wb-stat.sync.danger span { color: var(--wb-danger); border-color: color-mix(in srgb, var(--wb-danger) 40%, transparent); }
      .wb-stat.sync.pending, .wb-stat.sync.pending span { color: var(--wb-warn); border-color: color-mix(in srgb, var(--wb-warn) 40%, transparent); }
      .wb-stat-spacer { flex: 1 1 auto; }

      .wb-tabs { display: flex; align-items: center; gap: 4px; padding: 0 22px; border-bottom: 1px solid var(--wb-line); flex-wrap: wrap; }
      .wb-tab {
        position: relative; border: 0; background: transparent; cursor: pointer;
        padding: 9px 12px 10px; font-size: 13px; font-weight: 550; color: var(--wb-faint);
        display: inline-flex; align-items: center; gap: 6px;
      }
      .wb-tab::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px; border-radius: 2px; background: transparent; }
      .wb-tab.on { color: var(--wb-ink); }
      .wb-tab.on::after { background: var(--wb-accent); }
      .wb-tab-count { font-size: 11px; padding: 0 6px; border-radius: 999px; background: var(--wb-sunken); color: var(--wb-faint); }
      .wb-tab.on .wb-tab-count { background: var(--wb-accent-soft); color: var(--wb-accent); }
      .wb-tools { margin-left: auto; display: flex; align-items: center; gap: 8px; padding: 6px 0; }

      .wb-search { display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 8px; border: 1px solid var(--wb-line); border-radius: 8px; background: var(--wb-raised); color: var(--wb-faint); }
      .wb-search:focus-within { border-color: var(--wb-accent); }
      .wb-search-input { width: 168px; border: 0; outline: none; background: transparent; color: var(--wb-ink); font: inherit; font-size: 12px; }

      .wb-seg { display: inline-flex; padding: 2px; gap: 2px; background: var(--wb-sunken); border-radius: 8px; }
      .wb-seg-item { border: 0; background: transparent; border-radius: 6px; padding: 4px 10px; font-size: 12px; color: var(--wb-faint); cursor: pointer; }
      .wb-seg-item.on { background: var(--wb-raised); color: var(--wb-ink); box-shadow: 0 1px 2px rgba(0,0,0,.08); font-weight: 550; }

      .wb-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 16px 22px 28px; }
      .wb-pane { display: flex; flex-direction: column; gap: 12px; max-width: 1180px; }

      .wb-btn {
        display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px;
        border: 1px solid var(--wb-line); border-radius: 8px; background: var(--wb-raised);
        cursor: pointer; font-size: 12.5px; white-space: nowrap;
      }
      .wb-btn:hover { border-color: var(--wb-line-strong); }
      .wb-btn:disabled { opacity: .5; cursor: not-allowed; }
      .wb-icon-btn:disabled { opacity: .4; cursor: not-allowed; }
      .wb-check:disabled { opacity: .55; cursor: progress; }
      .wb-btn.is-pending { cursor: progress; }
      .wb-spin {
        display: inline-block; flex: none; border-radius: 50%;
        border: 1.6px solid currentColor; border-right-color: transparent;
        animation: wb-rotate .7s linear infinite;
      }
      @keyframes wb-rotate { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { .wb-spin { animation-duration: 2s; } }
      .wb-btn-primary { background: var(--wb-accent); border-color: var(--wb-accent); color: #fff; }
      .wb-btn-primary:hover { filter: brightness(1.05); border-color: var(--wb-accent); }
      .wb-btn-ghost { background: transparent; }
      .wb-icon-btn {
        display: inline-flex; align-items: center; justify-content: center;
        width: 26px; height: 26px; border: 0; border-radius: 7px; background: transparent;
        color: var(--wb-faint); cursor: pointer;
      }
      .wb-icon-btn:hover { background: var(--wb-sunken); color: var(--wb-ink); }
      .wb-icon-btn.danger { color: var(--wb-danger); background: color-mix(in srgb, var(--wb-danger) 12%, transparent); }
      .wb-row-actions { display: flex; align-items: center; gap: 2px; }

      .wb-input {
        font: inherit; font-size: 12.5px; color: var(--wb-ink);
        background: var(--wb-raised); border: 1px solid var(--wb-line);
        border-radius: 8px; padding: 7px 10px; outline: none; min-width: 0;
      }
      .wb-input:focus { border-color: var(--wb-accent); box-shadow: 0 0 0 3px var(--wb-accent-soft); }
      .wb-input::placeholder { color: var(--wb-faint); }
      .wb-input-title { font-size: 13.5px; }
      .wb-textarea { resize: vertical; line-height: 1.55; }
      .wb-select { padding-right: 6px; }
      .wb-select-wide { max-width: 220px; }
      .wb-select-cat { min-width: 92px; }
      .wb-select-pri { min-width: 92px; }
      .wb-date { width: 140px; }
      .wb-hours { width: 96px; }
      .wb-input.need { border-color: color-mix(in srgb, var(--wb-warn) 55%, transparent); background: color-mix(in srgb, var(--wb-warn) 6%, transparent); }

      .wb-composer { border: 1px solid var(--wb-line); border-radius: 12px; background: var(--wb-raised); padding: 8px; display: flex; flex-direction: column; gap: 6px; }
      .wb-composer-title { border: 0; background: transparent; padding: 2px 6px; font-size: 13.5px; }
      .wb-composer-title:focus { box-shadow: none; }
      .wb-composer-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .wb-composer-row .wb-input { padding: 5px 8px; font-size: 12px; }
      .wb-composer-row .wb-date { width: 130px; }
      .wb-composer-row .wb-hours { width: 82px; }
      .wb-composer-row .wb-select-cat { min-width: 82px; }
      .wb-composer-row .wb-select-pri { min-width: 88px; }
      .wb-composer-row .wb-btn { margin-left: auto; height: 28px; padding: 0 10px; }

      /* 录入区左边收窄，右边腾出一条轮动带：老任务不再只靠往下翻才看得见。 */
      /* 两块各自按内容高度排，不互相拉高——录入框被撑成一大块空白很难看。 */
      .wb-top { display: grid; grid-template-columns: minmax(0, 1fr) 292px; gap: 10px; align-items: start; }
      .wb-spot {
        position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0;
        border: 1px solid var(--wb-line); border-radius: 12px; padding: 8px 10px 10px;
        background: linear-gradient(180deg, color-mix(in srgb, var(--wb-violet) 7%, var(--wb-raised)), var(--wb-raised));
      }
      .wb-spot.paused { background: var(--wb-raised); }
      .wb-spot-head { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--wb-faint); }
      .wb-spot-label { display: inline-flex; align-items: center; gap: 4px; color: var(--wb-violet); font-weight: 600; }
      .wb-spot-count { margin-left: auto; font-variant-numeric: tabular-nums; letter-spacing: .2px; }
      .wb-spot-nav { display: flex; align-items: center; gap: 1px; }
      /* 一屏三条：每条只占一行，标题在可用宽度里省略，行高固定，卡片高度就不跳。 */
      .wb-spot-rows { display: flex; flex-direction: column; gap: 1px; min-width: 0; animation: wb-spot-slide .34s ease-out; }
      @keyframes wb-spot-slide { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: none; } }
      .wb-spot-row {
        display: flex; align-items: center; gap: 6px; min-width: 0; height: 24px;
        border: 0; border-radius: 6px; background: transparent; padding: 0 4px;
        font: inherit; color: inherit; text-align: left; cursor: pointer;
      }
      .wb-spot-row:hover { background: color-mix(in srgb, var(--wb-violet) 9%, transparent); }
      /* 类型只用一个小圆点：这里一行就 24px，放整块 chip 会把标题挤没。 */
      .wb-spot-dot { flex: 0 0 auto; width: 6px; height: 6px; border-radius: 50%; background: var(--wb-faint); }
      .wb-spot-dot.requirement { background: var(--wb-accent); }
      .wb-spot-dot.bug { background: var(--wb-danger); }
      .wb-spot-dot.maintenance { background: color-mix(in srgb, var(--wb-faint) 70%, transparent); }
      .wb-spot-row-title { flex: 1 1 auto; min-width: 0; font-size: 12.5px; color: var(--wb-ink); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .wb-spot-row.overdue .wb-spot-row-title { color: var(--wb-danger); }
      .wb-spot-row-due { flex: 0 0 auto; font-size: 11px; color: var(--wb-faint); }
      .wb-spot-row-due.danger { color: var(--wb-danger); }
      .wb-spot-none {
        display: flex; flex-direction: row; align-items: center; justify-content: center; gap: 6px;
        min-height: 64px; color: var(--wb-faint); font-size: 12px;
      }
      .wb-spot-bar { height: 2px; border-radius: 2px; background: color-mix(in srgb, var(--wb-line) 70%, transparent); overflow: hidden; }
      .wb-spot-bar i { display: block; height: 100%; width: 100%; transform-origin: left center; background: var(--wb-violet); animation: wb-spot-run 5s linear forwards; }
      @keyframes wb-spot-run { from { transform: scaleX(0); } to { transform: scaleX(1); } }

      /* 从轮动面板跳过来的那张卡闪一下，让人确认「跳到的就是这条」。 */
      .wb-todo-flash { animation: wb-todo-flash 1.6s ease-out; }
      @keyframes wb-todo-flash {
        0%, 55% { box-shadow: 0 0 0 2px color-mix(in srgb, var(--wb-violet) 65%, transparent); }
        100% { box-shadow: 0 0 0 2px transparent; }
      }
      .wb-compose-hint { margin: -2px 2px 0; font-size: 11.5px; color: var(--wb-warn); }

      .wb-list-head { display: flex; align-items: center; gap: 10px; color: var(--wb-faint); font-size: 12px; }
      /* 待办用卡片墙：一屏能看到更多条目，类型/工时/项目这些标签也更好扫。 */
      .wb-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(268px, 1fr)); gap: 10px; align-items: stretch; }

      /* 项目筛选条：横向滚动，项目多了也不撑破布局。 */
      .wb-pfilter { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .wb-pfilter-label { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--wb-faint); flex: none; }
      .wb-pfilter-list {
        display: flex; align-items: center; gap: 6px; min-width: 0;
        overflow-x: auto; padding-bottom: 2px; scrollbar-width: thin;
      }
      .wb-pfilter-chip {
        display: inline-flex; align-items: center; gap: 5px; flex: none; max-width: 220px;
        font: inherit; font-size: 11.5px; padding: 3px 9px; border-radius: 999px;
        border: 1px solid var(--wb-line); background: var(--wb-raised); color: var(--wb-faint);
        cursor: pointer;
      }
      .wb-pfilter-chip:hover { border-color: var(--wb-line-strong); color: var(--wb-ink); }
      .wb-pfilter-chip.on { color: var(--wb-accent); border-color: color-mix(in srgb, var(--wb-accent) 40%, transparent); background: var(--wb-accent-soft); font-weight: 550; }
      .wb-pfilter-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .wb-pfilter-chip b { font-weight: 600; font-variant-numeric: tabular-nums; opacity: .8; }
      .wb-pfilter-chip.on b { opacity: 1; }
      .wb-filter-tag {
        display: inline-flex; align-items: center; gap: 4px; max-width: 240px;
        font: inherit; font-size: 11.5px; padding: 2px 8px; border-radius: 999px;
        border: 1px solid color-mix(in srgb, var(--wb-accent) 40%, transparent);
        background: var(--wb-accent-soft); color: var(--wb-accent); cursor: pointer;
      }
      .wb-filter-tag:hover { filter: brightness(.96); }
      .wb-filter-tag.cat-bug { color: var(--wb-danger); border-color: color-mix(in srgb, var(--wb-danger) 36%, transparent); background: color-mix(in srgb, var(--wb-danger) 8%, transparent); }
      .wb-filter-tag.cat-maintenance { color: var(--wb-ink); border-color: var(--wb-line-strong); background: var(--wb-sunken); }
      .wb-filters { display: flex; flex-direction: column; gap: 6px; }
      .wb-pfilter-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--wb-faint); flex: none; }
      .wb-pfilter-chip.cat-requirement .wb-pfilter-dot { background: var(--wb-accent); }
      .wb-pfilter-chip.cat-bug .wb-pfilter-dot { background: var(--wb-danger); }
      .wb-pfilter-chip.cat-maintenance .wb-pfilter-dot { background: color-mix(in srgb, var(--wb-ink) 38%, transparent); }
      .wb-pfilter-chip.cat-requirement.on { color: var(--wb-accent); border-color: color-mix(in srgb, var(--wb-accent) 40%, transparent); background: var(--wb-accent-soft); }
      .wb-pfilter-chip.cat-bug.on { color: var(--wb-danger); border-color: color-mix(in srgb, var(--wb-danger) 40%, transparent); background: color-mix(in srgb, var(--wb-danger) 9%, transparent); }
      .wb-pfilter-chip.cat-maintenance.on { color: var(--wb-ink); border-color: var(--wb-line-strong); background: var(--wb-sunken); }
      .wb-pfilter-hours { font-size: 10.5px; color: var(--wb-accent); font-variant-numeric: tabular-nums; }
      .wb-pfilter-chip.cat-bug .wb-pfilter-hours { color: var(--wb-danger); }

      /* 需求工时：三格数字 + 一条完成占比，颜色和待办卡片上的分类标签一致。 */
      .wb-hours-panel {
        display: flex; flex-direction: column; gap: 7px;
        border: 1px solid var(--wb-line); border-radius: 12px; background: var(--wb-raised); padding: 8px 12px 9px;
      }
      .wb-hours-head { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--wb-faint); }
      .wb-hours-title { font-size: 12px; font-weight: 600; color: var(--wb-ink); }
      .wb-hours-sub { color: var(--wb-faint); }
      .wb-hours-percent { font-size: 11.5px; color: var(--wb-ok); font-variant-numeric: tabular-nums; }
      .wb-hours-body { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
      .wb-hours-cell {
        display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; min-width: 0;
        border: 0; border-radius: 9px; padding: 7px 9px; text-align: left;
        font: inherit; color: var(--wb-faint); background: var(--wb-sunken);
      }
      .wb-hours-cell-label { font-size: 11.5px; }
      .wb-hours-cell b { font-size: 15px; font-variant-numeric: tabular-nums; }
      .wb-hours-cell em { margin-left: auto; font-size: 11px; font-style: normal; opacity: .8; }
      button.wb-hours-cell { cursor: pointer; }
      button.wb-hours-cell:hover { box-shadow: inset 0 0 0 1px var(--wb-line-strong); }
      .wb-hours-cell.open { background: color-mix(in srgb, var(--wb-accent) 9%, transparent); }
      .wb-hours-cell.open b { color: var(--wb-accent); }
      .wb-hours-cell.done { background: color-mix(in srgb, var(--wb-ok) 9%, transparent); }
      .wb-hours-cell.done b { color: var(--wb-ok); }
      .wb-hours-cell.overdue { background: color-mix(in srgb, var(--wb-danger) 8%, transparent); }
      .wb-hours-cell.overdue b { color: var(--wb-danger); }
      .wb-hours-cell.zero { background: var(--wb-sunken); }
      .wb-hours-cell.zero b { color: var(--wb-faint); }
      .wb-hours-bar { height: 4px; border-radius: 999px; background: var(--wb-sunken); overflow: hidden; }
      .wb-hours-bar-fill {
        height: 100%; border-radius: 999px; transition: width .2s ease;
        background: linear-gradient(90deg, var(--wb-ok), color-mix(in srgb, var(--wb-ok) 55%, var(--wb-accent)));
      }

      .wb-todo {
        position: relative; overflow: hidden;
        display: flex; flex-direction: column; gap: 6px;
        padding: 13px 11px 10px 12px;
        border: 1px solid var(--wb-line); border-radius: 12px; background: var(--wb-raised);
      }
      /* 卡片顶边用类型色标出来，一屏几十张也能快速分组。 */
      .wb-todo::before {
        content: ''; position: absolute; inset: 0 0 auto; height: 2px;
        background: var(--wb-line-strong);
      }
      .wb-todo.cat-requirement::before { background: linear-gradient(90deg, var(--wb-accent), color-mix(in srgb, var(--wb-accent) 18%, transparent)); }
      .wb-todo.cat-bug::before { background: linear-gradient(90deg, var(--wb-danger), color-mix(in srgb, var(--wb-danger) 18%, transparent)); }
      .wb-todo.cat-maintenance::before { background: linear-gradient(90deg, color-mix(in srgb, var(--wb-ink) 26%, transparent), transparent); }
      .wb-todo.done::before { opacity: .35; }
      .wb-todo:hover { border-color: var(--wb-line-strong); box-shadow: 0 2px 10px rgba(0,0,0,.05); }
      .wb-todo.overdue { border-left: 3px solid var(--wb-danger); padding-left: 10px; }
      .wb-todo.done { background: var(--wb-sunken); }
      .wb-todo.done .wb-meta { opacity: .75; }
      .wb-todo-editing { display: block; padding: 0; border-style: dashed; grid-column: 1 / -1; }
      .wb-todo-top { display: flex; align-items: flex-start; gap: 8px; }
      /* 待办右上角的项目简称小徽标：一眼看出这条待办属于哪个项目，同项目同色。 */
      .wb-proj-badge {
        flex: none; margin-top: 1px; padding: 1px 6px; border-radius: 6px;
        font-size: 11px; line-height: 17px; font-weight: 600; letter-spacing: .02em;
        border: 1px solid transparent; cursor: default; white-space: nowrap;
      }
      .wb-proj-badge.tone-blue { color: var(--wb-accent); background: color-mix(in srgb, var(--wb-accent) 12%, transparent); border-color: color-mix(in srgb, var(--wb-accent) 26%, transparent); }
      .wb-proj-badge.tone-violet { color: var(--wb-violet); background: color-mix(in srgb, var(--wb-violet) 12%, transparent); border-color: color-mix(in srgb, var(--wb-violet) 26%, transparent); }
      .wb-proj-badge.tone-teal { color: var(--wb-teal); background: color-mix(in srgb, var(--wb-teal) 12%, transparent); border-color: color-mix(in srgb, var(--wb-teal) 26%, transparent); }
      .wb-proj-badge.tone-amber { color: var(--wb-warn); background: color-mix(in srgb, var(--wb-warn) 12%, transparent); border-color: color-mix(in srgb, var(--wb-warn) 26%, transparent); }
      .wb-proj-badge.tone-green { color: var(--wb-ok); background: color-mix(in srgb, var(--wb-ok) 12%, transparent); border-color: color-mix(in srgb, var(--wb-ok) 26%, transparent); }
      .wb-proj-badge.tone-rose { color: var(--wb-danger); background: color-mix(in srgb, var(--wb-danger) 10%, transparent); border-color: color-mix(in srgb, var(--wb-danger) 24%, transparent); }
      /* 超过 6 个项目后的自动生成色：用内联 --wb-badge-color 驱动，浅底 + 同色描边。 */
      .wb-proj-badge.tone-custom { color: var(--wb-badge-color); background: color-mix(in srgb, var(--wb-badge-color) 12%, transparent); border-color: color-mix(in srgb, var(--wb-badge-color) 28%, transparent); }
      .wb-todo-actions { margin-left: auto; flex: none; opacity: .55; transition: opacity .12s ease; }
      .wb-todo:hover .wb-todo-actions, .wb-todo-actions:focus-within { opacity: 1; }
      .wb-check {
        margin-top: 2px; width: 18px; height: 18px; border-radius: 6px; flex: none;
        border: 1.5px solid var(--wb-line-strong); background: transparent;
        display: inline-flex; align-items: center; justify-content: center;
        color: transparent; cursor: pointer; padding: 0;
      }
      .wb-check:hover { border-color: var(--wb-accent); }
      .wb-check.on { background: var(--wb-accent); border-color: var(--wb-accent); color: #fff; }
      .wb-todo-main { min-width: 0; display: flex; flex-direction: column; gap: 6px; flex: 1 1 auto; }
      .wb-todo-title {
        flex: 1 1 auto; min-width: 0;
        font-size: 13.5px; font-weight: 550; line-height: 1.5; word-break: break-word; cursor: text;
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
      }
      .wb-todo.done .wb-todo-title { color: var(--wb-faint); text-decoration: line-through; font-weight: 400; }
      .wb-todo-note { margin: 0; font-size: 12px; color: var(--wb-faint); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
      /* 标签贴卡片底部，同一行的卡片底部对齐。 */
      .wb-meta { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-top: auto; }
      .wb-todo-project {
        display: flex; align-items: center; gap: 4px; min-width: 0; max-width: 100%;
        border: 0; background: transparent; padding: 0; cursor: pointer;
        font: inherit; font-size: 11.5px; color: var(--wb-accent);
      }
      .wb-todo-project:hover { text-decoration: underline; }
      .wb-todo-project-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .wb-todo.done .wb-todo-project { color: var(--wb-faint); }

      .wb-chip {
        display: inline-flex; align-items: center; gap: 4px; max-width: 100%;
        font-size: 11px; line-height: 1.7; padding: 0 7px; border-radius: 999px;
        border: 1px solid var(--wb-line); background: var(--wb-sunken); color: var(--wb-faint);
      }
      .wb-chip-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

      /* 标签：色值放在 .tag-* 上，标签块和右键菜单里的圆点共用一套。 */
      .tag-blue { --c: #3b82f6; }
      .tag-green { --c: #16a34a; }
      .tag-amber { --c: #d97706; }
      .tag-violet { --c: #7c3aed; }
      .tag-teal { --c: #0d9488; }
      .tag-red { --c: #dc2626; }
      .tag-gray { --c: #6b7280; }
      .wb-tags { display: flex; flex-wrap: wrap; gap: 4px; }
      .wb-tag {
        display: inline-flex; align-items: center; max-width: 100%;
        font-size: 10.5px; line-height: 1.7; padding: 0 7px; border-radius: 999px;
        border: 1px solid color-mix(in srgb, var(--c) 34%, transparent);
        background: color-mix(in srgb, var(--c) 11%, transparent);
        color: color-mix(in srgb, var(--c) 74%, var(--wb-ink));
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .wb-todo.done .wb-tag { opacity: .6; }
      .wb-tag-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }

      /* 右键标签菜单：比弹窗轻，点外面就散。 */
      .wb-menu-layer { position: fixed; inset: 0; z-index: 70; }
      .wb-menu {
        position: absolute; min-width: 200px; max-width: 240px; padding: 6px;
        display: flex; flex-direction: column; gap: 2px;
        background: var(--wb-surface); border: 1px solid var(--wb-line-strong);
        border-radius: 10px; box-shadow: 0 16px 40px rgba(0,0,0,.22);
      }
      .wb-menu-head { display: flex; align-items: center; gap: 4px; padding: 3px 7px 4px; font-size: 11px; color: var(--wb-faint); }
      .wb-menu-item {
        display: flex; align-items: center; gap: 7px; width: 100%;
        padding: 6px 7px; border: 0; border-radius: 7px; background: transparent;
        color: var(--wb-ink); font: inherit; font-size: 12.5px; text-align: left; cursor: pointer;
      }
      .wb-menu-item:hover { background: var(--wb-sunken); }
      .wb-menu-item.on { color: var(--wb-accent); }
      .wb-menu-item:disabled { opacity: .5; cursor: default; }
      .wb-menu-check { width: 12px; flex: none; display: inline-flex; justify-content: center; }
      .wb-menu-text { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .wb-menu-sep { height: 1px; margin: 4px 2px; background: var(--wb-line); }
      .wb-menu-empty { margin: 0 7px 4px; font-size: 11.5px; color: var(--wb-faint); }

      /* 标签维护弹窗 */
      .wb-tag-list { display: flex; flex-direction: column; gap: 7px; }
      .wb-tag-row { display: flex; align-items: center; gap: 8px; }
      .wb-tag-row .wb-input { flex: 1 1 auto; min-width: 0; }
      .wb-tag-color { flex: none; width: 74px; }
      .wb-tag-new { display: flex; align-items: center; gap: 8px; padding-top: 10px; border-top: 1px dashed var(--wb-line); }
      .wb-tag-new .wb-input:first-child { flex: 1 1 auto; min-width: 0; }
      .wb-tag-hint { margin: 0; font-size: 11.5px; line-height: 1.6; color: var(--wb-faint); }

      /* 周报导出：预览是等宽文本，模板和参数表放在同一条竖排里滚动。 */
      .wb-report-pane { display: flex; flex-direction: column; gap: 9px; }
      .wb-report-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .wb-report-nav { display: inline-flex; align-items: center; gap: 2px; }
      .wb-report-nav .wb-flip { transform: scaleX(-1); }
      .wb-report-week { display: inline-flex; align-items: baseline; gap: 6px; font-size: 13px; font-weight: 600; min-width: 132px; justify-content: center; font-variant-numeric: tabular-nums; }
      .wb-report-week em { font-style: normal; font-size: 11px; font-weight: 400; color: var(--wb-faint); }
      .wb-report-sum { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .wb-report-preview { margin: 0; padding: 12px 14px; max-height: 50vh; overflow: auto; border: 1px solid var(--wb-line); border-radius: 10px; background: var(--wb-sunken); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.68; white-space: pre-wrap; word-break: break-word; }
      .wb-report-loading { display: flex; align-items: center; gap: 8px; padding: 28px 4px; font-size: 12.5px; color: var(--wb-faint); }
      .wb-report-textarea { min-height: 200px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.6; }
      .wb-report-tpl-bar { display: flex; align-items: center; gap: 8px; }
      .wb-report-path { font-size: 11.5px; color: var(--wb-faint); max-width: 46%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .wb-vars { border: 1px solid var(--wb-line); border-radius: 10px; background: var(--wb-raised); overflow: hidden; }
      .wb-vars-head { display: flex; align-items: center; gap: 6px; width: 100%; padding: 8px 10px; border: 0; background: transparent; color: var(--wb-faint); font: inherit; font-size: 11.5px; text-align: left; cursor: pointer; }
      .wb-vars-head:hover { color: var(--wb-ink); }
      .wb-vars-head svg { transition: transform .15s ease; }
      .wb-vars-open { transform: rotate(90deg); }
      .wb-vars-body { display: flex; flex-direction: column; gap: 8px; padding: 2px 8px 10px; max-height: 30vh; overflow: auto; }
      .wb-vars-group { display: flex; flex-direction: column; gap: 1px; }
      .wb-vars-title { font-size: 11px; color: var(--wb-faint); padding: 2px 6px; }
      .wb-var-row { display: grid; grid-template-columns: 132px minmax(0, 1fr) auto; gap: 8px; align-items: baseline; padding: 4px 6px; border: 0; border-radius: 7px; background: transparent; font: inherit; text-align: left; cursor: pointer; }
      .wb-var-row:hover { background: var(--wb-sunken); }
      .wb-var-row code { font-size: 11.5px; color: var(--wb-accent); }
      .wb-var-desc { font-size: 11.5px; color: var(--wb-faint); }
      .wb-var-sample { font-size: 11px; color: var(--wb-faint); opacity: .8; white-space: nowrap; }
      .wb-chip.danger, .wb-chip-ws.danger { color: var(--wb-danger); border-color: color-mix(in srgb, var(--wb-danger) 40%, transparent); background: color-mix(in srgb, var(--wb-danger) 8%, transparent); }
      .wb-chip.warn, .wb-chip-ws.warn { color: var(--wb-warn); border-color: color-mix(in srgb, var(--wb-warn) 40%, transparent); background: color-mix(in srgb, var(--wb-warn) 8%, transparent); }
      /* 处理时长：未超线保持普通 chip；3/7/15/30 天逐级升级，越久越醒目。 */
      .wb-age-chip { font-variant-numeric: tabular-nums; }
      .wb-age-chip.marked { font-weight: 600; }
      .wb-age-chip.d3 { color: var(--wb-warn); border-color: color-mix(in srgb, var(--wb-warn) 42%, transparent); background: color-mix(in srgb, var(--wb-warn) 10%, transparent); }
      .wb-age-chip.d7 { color: color-mix(in srgb, var(--wb-danger) 55%, var(--wb-warn)); border-color: color-mix(in srgb, var(--wb-danger) 44%, var(--wb-warn) 24%, transparent); background: color-mix(in srgb, var(--wb-danger) 24%, var(--wb-warn) 12%, transparent); }
      .wb-age-chip.d15 { color: var(--wb-danger); border-color: color-mix(in srgb, var(--wb-danger) 55%, transparent); background: color-mix(in srgb, var(--wb-danger) 14%, transparent); }
      .wb-age-chip.m1 { color: #fff; border-color: var(--wb-danger); background: var(--wb-danger); box-shadow: 0 0 0 2px color-mix(in srgb, var(--wb-danger) 22%, transparent); }
      .wb-todo.done .wb-age-chip { opacity: .78; }
      .wb-chip-ws.ok { color: var(--wb-ok); border-color: color-mix(in srgb, var(--wb-ok) 32%, transparent); background: color-mix(in srgb, var(--wb-ok) 8%, transparent); }
      .wb-chip-link { color: var(--wb-accent); border-color: var(--wb-accent-soft); background: var(--wb-accent-soft); }
      .wb-chip-link:hover:not(:disabled) { color: var(--wb-accent); border-color: var(--wb-accent); background: color-mix(in srgb, var(--wb-accent) 14%, transparent); }
      .wb-priority.p1, .wb-priority.p2 { color: var(--wb-danger); border-color: color-mix(in srgb, var(--wb-danger) 30%, transparent); }
      .wb-priority.p3, .wb-priority.p4 { color: var(--wb-warn); border-color: color-mix(in srgb, var(--wb-warn) 30%, transparent); }
      .wb-priority.p5 { color: var(--wb-faint); }
      .wb-priority.p6, .wb-priority.p7, .wb-priority.p8, .wb-priority.p9, .wb-priority.p10 { color: var(--wb-faint); opacity: .85; }
      /* P1 头上的优先序号圆点：绝对定位在「优先级 P1」chip 左上角，点击调整顺序。 */
      .wb-priority-wrap { position: relative; display: inline-flex; align-items: center; }
      .wb-priority.has-order { padding-left: 15px; }
      .wb-p1-order {
        position: absolute; top: -8px; left: -8px; z-index: 1;
        min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px;
        border: 1.5px solid var(--wb-raised); background: var(--wb-danger); color: #fff;
        font: inherit; font-size: 10px; font-weight: 700; line-height: 1;
        font-variant-numeric: tabular-nums; letter-spacing: 0;
        display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; box-shadow: 0 1px 3px rgba(0, 0, 0, .22);
      }
      .wb-p1-order:hover:not(:disabled) { filter: brightness(1.08); }
      .wb-p1-order.open { outline: 2px solid color-mix(in srgb, var(--wb-danger) 32%, transparent); outline-offset: 1px; }
      .wb-p1-order:disabled { cursor: default; opacity: .6; }
      /* P1 序号菜单：只列连续的 1..N，选完即提交。 */
      .wb-menu.wb-menu-narrow.wb-menu-order { min-width: 140px; max-width: 176px; max-height: min(280px, 70vh); overflow-y: auto; }
      .wb-menu-order .wb-menu-item { padding: 5px 7px; }
      .wb-order-num {
        flex: none; width: 18px; height: 18px; border-radius: 999px;
        display: inline-flex; align-items: center; justify-content: center;
        font-size: 10.5px; font-weight: 700; font-variant-numeric: tabular-nums;
        color: var(--wb-danger); background: color-mix(in srgb, var(--wb-danger) 12%, transparent);
      }
      .wb-order-opt.on .wb-order-num { color: #fff; background: var(--wb-danger); }
      /* 「优先级」这颗 chip 是个按钮：hover 才有边框加深 + 小箭头露出来，
         平时看着仍是一颗普通 chip，不跟旁边的类型/工时抢注意力。 */
      .wb-chip-btn {
        font: inherit; cursor: pointer; appearance: none;
        transition: border-color .12s, color .12s, background .12s;
      }
      .wb-chip-btn:hover { border-color: var(--wb-line-strong); color: var(--wb-ink); background: var(--wb-surface); }
      .wb-chip-btn:hover .wb-chip-caret { opacity: .9; }
      .wb-chip-btn.open { border-color: var(--wb-accent); color: var(--wb-accent); }
      .wb-chip-btn:disabled { cursor: default; opacity: .6; }
      .wb-chip-caret { opacity: .45; transform: rotate(90deg); flex: none; }
      .wb-chip-btn.open .wb-chip-caret { transform: rotate(-90deg); opacity: .9; }
      /* 优先级下拉：十行，比右键标签菜单窄一点，过高时自身滚动，不顶出视口。 */
      .wb-menu.wb-menu-narrow { min-width: 168px; max-width: 190px; }
      .wb-menu.wb-menu-priority { min-width: 200px; max-width: 224px; max-height: min(360px, 72vh); overflow-y: auto; }
      .wb-menu-priority .wb-menu-item { padding: 5px 7px; }
      .wb-priority-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
      .wb-priority-dot.p1 { background: var(--wb-danger); }
      .wb-priority-dot.p2 { background: color-mix(in srgb, var(--wb-danger) 62%, var(--wb-warn)); }
      .wb-priority-dot.p3 { background: var(--wb-warn); }
      .wb-priority-dot.p4 { background: color-mix(in srgb, var(--wb-warn) 60%, var(--wb-accent)); }
      .wb-priority-dot.p5 { background: var(--wb-accent); }
      .wb-priority-dot.p6 { background: var(--wb-teal); }
      .wb-priority-dot.p7 { background: color-mix(in srgb, var(--wb-teal) 45%, var(--wb-faint)); }
      .wb-priority-dot.p8 { background: var(--wb-faint); opacity: .8; }
      .wb-priority-dot.p9 { background: var(--wb-faint); opacity: .55; }
      .wb-priority-dot.p10 { background: var(--wb-faint); opacity: .35; }
      .wb-priority-opt.p1 .wb-menu-text { color: var(--wb-danger); }
      .wb-priority-hint { margin-left: auto; font-size: 10.5px; color: var(--wb-faint); flex: none; }
      /* 需求用主色、BUG 用告警红、日常维护保持中性，扫一眼就能分类。 */
      .wb-cat.requirement { color: var(--wb-accent); border-color: color-mix(in srgb, var(--wb-accent) 32%, transparent); background: var(--wb-accent-soft); }
      .wb-cat.bug { color: var(--wb-danger); border-color: color-mix(in srgb, var(--wb-danger) 32%, transparent); background: color-mix(in srgb, var(--wb-danger) 7%, transparent); }
      .wb-cat.maintenance { color: var(--wb-faint); }
      .wb-hours-chip { color: var(--wb-ink); font-variant-numeric: tabular-nums; }
      .wb-done-chip { color: var(--wb-ok); border-color: color-mix(in srgb, var(--wb-ok) 30%, transparent); background: color-mix(in srgb, var(--wb-ok) 7%, transparent); font-variant-numeric: tabular-nums; }
      .wb-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex: none; }
      .wb-chip-x { border: 0; background: transparent; padding: 0; display: inline-flex; cursor: pointer; color: inherit; opacity: .7; }
      .wb-chip-x:hover { opacity: 1; }

      .wb-editor { padding: 12px; display: flex; flex-direction: column; gap: 8px; background: var(--wb-surface); border-radius: 10px; }
      .wb-editor-row { display: flex; gap: 10px; flex-wrap: wrap; }
      .wb-field { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: var(--wb-faint); }
      .wb-field > span { padding-left: 2px; }
      .wb-field-grow { flex: 1 1 180px; }
      .wb-field-short { flex: 0 0 128px; }
      .wb-editor-actions { display: flex; justify-content: flex-end; gap: 8px; }

      .wb-projects { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
      .wb-project {
        position: relative; overflow: hidden;
        display: flex; flex-direction: column; gap: 10px;
        border: 1px solid var(--wb-line); border-radius: 12px; background: var(--wb-raised); padding: 16px 14px 14px;
      }
      /* 顶边按状态上色：进行中绿、暂停橙、已完成灰。 */
      .wb-project::before {
        content: ''; position: absolute; inset: 0 0 auto; height: 3px;
        background: var(--wb-line);
      }
      .wb-project.status-active::before { background: linear-gradient(90deg, var(--wb-ok), color-mix(in srgb, var(--wb-ok) 15%, transparent)); }
      .wb-project.status-paused::before { background: linear-gradient(90deg, var(--wb-warn), color-mix(in srgb, var(--wb-warn) 15%, transparent)); }
      .wb-project.status-done::before { background: linear-gradient(90deg, color-mix(in srgb, var(--wb-ink) 30%, transparent), transparent); }
      .wb-project:hover { border-color: var(--wb-line-strong); }
      .wb-project-head { display: flex; align-items: flex-start; gap: 8px; }
      .wb-project-title { min-width: 0; flex: 1 1 auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      /* 项目名要能换行显示全：长中文名靠 ellipsis 截断等于看不到全称，也搜不到。 */
      .wb-project-name {
        display: inline-flex; align-items: flex-start; gap: 4px;
        margin: 0; padding: 0; border: 0; border-radius: 4px; background: transparent;
        font: inherit; font-size: 14px; font-weight: 600; line-height: 1.4;
        color: var(--wb-ink); text-align: left; cursor: pointer;
        min-width: 0; max-width: 100%;
      }
      .wb-project-name-text { min-width: 0; overflow-wrap: anywhere; word-break: break-word; white-space: normal; }
      .wb-project-name:hover { color: var(--wb-accent); }
      .wb-project-copy { flex: none; margin-top: 4px; opacity: 0; transition: opacity .15s ease; }
      .wb-project:hover .wb-project-copy, .wb-project-name:focus-visible .wb-project-copy { opacity: .7; }
      .wb-project-name:hover .wb-project-copy { opacity: 1; }
      .wb-pill { font-size: 10.5px; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--wb-line); color: var(--wb-faint); background: var(--wb-sunken); }
      .wb-pill.active { color: var(--wb-ok); border-color: color-mix(in srgb, var(--wb-ok) 32%, transparent); background: color-mix(in srgb, var(--wb-ok) 9%, transparent); }
      .wb-pill.paused { color: var(--wb-warn); border-color: color-mix(in srgb, var(--wb-warn) 32%, transparent); background: color-mix(in srgb, var(--wb-warn) 9%, transparent); }
      .wb-pill.done { color: var(--wb-faint); }
      .wb-project-head .wb-row-actions { margin-left: auto; }
      .wb-project-desc { margin: 0; font-size: 12.5px; color: var(--wb-faint); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
      .wb-project-ws { display: flex; flex-wrap: wrap; gap: 5px; }
      .wb-hint { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--wb-faint); }
      .wb-hint-block { display: block; padding: 8px 0; }
      /* 进度这一行本身是个入口：点一下就去待办里只剩这个项目。 */
      .wb-progress-row {
        display: flex; align-items: center; gap: 8px; width: 100%;
        margin: -2px -6px 0; padding: 4px 6px; border: 0; border-radius: 7px;
        background: transparent; color: inherit; font: inherit; cursor: pointer; text-align: left;
      }
      .wb-progress-row:hover { background: var(--wb-sunken); }
      .wb-progress-row:hover .wb-progress-text { color: var(--wb-accent); }
      .wb-progress-row:hover .wb-progress-go { text-decoration: underline; }
      .wb-progress { flex: 1 1 auto; height: 5px; border-radius: 999px; background: var(--wb-sunken); overflow: hidden; }
      .wb-progress-row:hover .wb-progress { background: color-mix(in srgb, var(--wb-accent) 14%, transparent); }
      .wb-progress-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--wb-accent), var(--wb-teal)); transition: width .2s ease; }
      .wb-progress-text { font-size: 11px; color: var(--wb-faint); white-space: nowrap; }
      .wb-progress-go { display: inline-flex; align-items: center; gap: 1px; font-size: 11px; color: var(--wb-accent); white-space: nowrap; }
      .wb-project-foot { display: flex; align-items: center; gap: 8px; margin-top: auto; }
      .wb-project-foot .wb-row-actions { margin-left: auto; }
      .wb-open-link {
        display: inline-flex; align-items: center; gap: 1px;
        border: 0; background: transparent; padding: 0; cursor: pointer;
        font: inherit; font-size: 11.5px; color: var(--wb-faint);
      }
      .wb-open-link:hover { color: var(--wb-accent); }

      .wb-facts { display: flex; flex-wrap: wrap; gap: 4px 10px; }
      .wb-fact { display: inline-flex; align-items: center; gap: 4px; min-width: 0; max-width: 100%; font-size: 11.5px; color: var(--wb-faint); }
      .wb-fact-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      /* 立项邮件是可点入口，形状还是标签，别做成大按钮抢视线。 */
      .wb-fact-action {
        border: 0; background: transparent; padding: 0; border-radius: 4px;
        font: inherit; font-size: 11.5px; color: var(--wb-faint);
        text-align: left; cursor: pointer;
      }
      .wb-fact-action:hover { color: var(--wb-accent); }
      .wb-fact-action:hover .wb-fact-text { text-decoration: underline; }
      .wb-fact-go { flex: none; opacity: .55; }
      .wb-res-summary { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; border: 0; background: transparent; padding: 0; cursor: pointer; text-align: left; }
      .wb-chip-res { cursor: pointer; }
      .wb-chip-res b { margin-left: 2px; font-weight: 600; color: var(--wb-ink); }
      .wb-chip-res:hover { border-color: var(--wb-accent); color: var(--wb-accent); }
      .wb-chip-res:hover b { color: var(--wb-accent); }
      .wb-chip-res.muted { cursor: default; }

      .wb-res-empty {
        display: flex; align-items: center; gap: 6px; width: 100%;
        padding: 6px 9px; border: 1px dashed var(--wb-line-strong, var(--wb-line));
        border-radius: 7px; background: transparent; cursor: pointer;
        font-size: 11.5px; color: var(--wb-faint); text-align: left;
      }
      .wb-res-empty:hover { border-color: var(--wb-accent); color: var(--wb-accent); background: var(--wb-sunken); }
      .wb-res-empty-add { margin-left: auto; font-size: 11px; opacity: .75; }
      /* 项目笔记：卡片入口、Markdown 编辑框与预览排版。 */
      .wb-note-chip {
        align-self: flex-start; display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 9px; border-radius: 999px; border: 1px solid var(--wb-line);
        background: var(--wb-sunken); color: var(--wb-faint); font-size: 11.5px; cursor: pointer;
      }
      .wb-note-chip:hover { color: var(--wb-accent); border-color: var(--wb-accent); background: color-mix(in srgb, var(--wb-accent) 8%, transparent); }
      .wb-note-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .wb-note-title { display: inline-flex; align-items: center; gap: 6px; color: var(--wb-ink); font-weight: 600; font-size: 12.5px; }
      .wb-note-title .wb-hint { font-weight: 400; font-size: 11px; }
      .wb-note-head .wb-seg { margin-left: auto; }
      .wb-note-input {
        min-height: 300px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12.5px; line-height: 1.7; tab-size: 2;
      }
      .wb-note-foot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .wb-note-foot .wb-hint { font-size: 11px; margin-right: auto; }
      .wb-note-count { font-size: 11px; color: var(--wb-faint); }
      .wb-md-preview {
        min-height: 300px; max-height: 52vh; overflow: auto; padding: 12px 14px;
        border: 1px solid var(--wb-line); border-radius: 10px; background: var(--wb-sunken);
        font-size: 12.5px; line-height: 1.7; color: var(--wb-ink); word-break: break-word;
      }
      .wb-md-preview > :first-child { margin-top: 0; }
      .wb-md-preview > :last-child { margin-bottom: 0; }
      .wb-md-preview h1, .wb-md-preview h2, .wb-md-preview h3, .wb-md-preview h4 { margin: 12px 0 6px; line-height: 1.35; }
      .wb-md-preview h1 { font-size: 17px; padding-bottom: 5px; border-bottom: 1px solid var(--wb-line); }
      .wb-md-preview h2 { font-size: 15px; }
      .wb-md-preview h3 { font-size: 13.5px; }
      .wb-md-preview h4 { font-size: 12.5px; }
      .wb-md-preview p { margin: 6px 0; }
      .wb-md-preview ul, .wb-md-preview ol { margin: 6px 0; padding-left: 20px; }
      .wb-md-preview li { margin: 2px 0; }
      .wb-md-preview blockquote { margin: 8px 0; padding: 4px 10px; border-left: 3px solid var(--wb-accent); background: color-mix(in srgb, var(--wb-accent) 5%, transparent); color: var(--wb-faint); border-radius: 0 6px 6px 0; }
      .wb-md-preview code { padding: 1px 5px; border-radius: 5px; background: color-mix(in srgb, var(--wb-ink) 7%, transparent); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; }
      .wb-md-preview pre { margin: 8px 0; padding: 9px 11px; overflow: auto; border-radius: 8px; background: var(--wb-surface); border: 1px solid var(--wb-line); }
      .wb-md-preview pre code { padding: 0; background: transparent; }
      .wb-md-preview a { color: var(--wb-accent); text-decoration: underline; word-break: break-all; }
      .wb-md-preview hr { border: 0; border-top: 1px solid var(--wb-line); margin: 10px 0; }

      .wb-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 54px 20px; text-align: center; }
      .wb-empty-icon { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; background: var(--wb-sunken); color: var(--wb-faint); }
      .wb-empty-title { margin: 4px 0 0; font-size: 13.5px; font-weight: 550; }
      .wb-empty-hint { margin: 0; font-size: 12px; color: var(--wb-faint); max-width: 420px; }

      .wb-banner {
        display: flex; align-items: center; gap: 8px; margin: 0 22px 8px;
        padding: 8px 10px; border-radius: 8px; font-size: 12px;
        color: var(--wb-danger); background: color-mix(in srgb, var(--wb-danger) 8%, transparent);
        border: 1px solid color-mix(in srgb, var(--wb-danger) 26%, transparent);
      }
      .wb-banner .wb-icon-btn { margin-left: auto; }

      .wb-overlay { position: fixed; inset: 0; z-index: 60; background: rgba(15,18,22,.4); display: flex; align-items: center; justify-content: center; padding: 24px; }
      .wb-dialog { width: min(640px, 100%); max-height: min(86vh, 820px); display: flex; flex-direction: column; background: var(--wb-surface); color: var(--wb-ink); border: 1px solid var(--wb-line); border-radius: 14px; box-shadow: 0 24px 64px rgba(0,0,0,.26); }
      .wb-dialog-head { display: flex; align-items: center; gap: 10px; padding: 16px 18px 10px; }
      .wb-dialog-head h2 { margin: 0; font-size: 15px; font-weight: 650; }
      .wb-dialog-head .wb-icon-btn { margin-left: auto; }
      .wb-dialog-body { padding: 4px 18px 16px; overflow: auto; display: flex; flex-direction: column; gap: 11px; }
      .wb-dialog-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 18px 16px; border-top: 1px solid var(--wb-line); }

      .wb-section { border-top: 1px solid var(--wb-line); padding-top: 12px; display: flex; flex-direction: column; gap: 8px; }
      .wb-subsection { border-top: 1px solid var(--wb-line); padding-top: 10px; display: flex; flex-direction: column; gap: 6px; }
      .wb-section-head { display: flex; align-items: baseline; gap: 8px; }
      .wb-section-head h3 { margin: 0; font-size: 12.5px; font-weight: 600; }
      .wb-section-head .wb-hint { margin-left: auto; }
      .wb-section-hint { margin: 0; font-size: 11.5px; color: var(--wb-faint); line-height: 1.6; }
      .wb-ws-list { display: flex; flex-direction: column; gap: 4px; max-height: 220px; overflow: auto; }
      .wb-ws-item {
        display: flex; align-items: center; gap: 9px; text-align: left; width: 100%;
        padding: 7px 9px; border: 1px solid var(--wb-line); border-radius: 8px;
        background: var(--wb-raised); cursor: pointer;
      }
      .wb-ws-item:hover { border-color: var(--wb-line-strong); }
      .wb-ws-item.on { border-color: var(--wb-accent); background: var(--wb-accent-soft); }
      .wb-ws-box {
        width: 16px; height: 16px; flex: none; border-radius: 5px; border: 1.5px solid var(--wb-line-strong);
        display: inline-flex; align-items: center; justify-content: center; color: transparent;
      }
      .wb-ws-item.on .wb-ws-box { background: var(--wb-accent); border-color: var(--wb-accent); color: #fff; }
      .wb-ws-text { min-width: 0; display: flex; flex-direction: column; }
      .wb-ws-name { font-size: 12.5px; }
      .wb-ws-path { font-size: 11px; color: var(--wb-faint); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .wb-manual { display: flex; gap: 8px; }
      .wb-manual .wb-input { flex: 1 1 auto; }
      .wb-error-text { margin: 0; font-size: 11.5px; color: var(--wb-danger); }
      .wb-selected { display: flex; flex-wrap: wrap; gap: 5px; }
      .wb-mini-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
      .wb-mini-list li { display: flex; align-items: center; gap: 7px; font-size: 12px; padding: 4px 6px; border-radius: 6px; background: var(--wb-sunken); }
      .wb-mini-list li.done { color: var(--wb-faint); text-decoration: line-through; }
      .wb-mini-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--wb-accent); flex: none; }
      .wb-mini-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .wb-mini-meta { margin-left: auto; font-size: 11px; color: var(--wb-faint); }
      .wb-mini-more { color: var(--wb-faint); background: transparent !important; padding-left: 0 !important; }

      .wb-dialog-wide { width: min(720px, 100%); }
      .wb-pane-box { display: flex; flex-direction: column; gap: 11px; }
      .wb-form-row { display: flex; gap: 10px; flex-wrap: wrap; }
      .wb-form-actions { display: flex; justify-content: flex-end; gap: 8px; }
      .wb-btn-block { width: 100%; justify-content: center; border-style: dashed; }
      .wb-seg-block { display: flex; width: 100%; }
      .wb-seg-block .wb-seg-item { flex: 1 1 auto; display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 6px 8px; }
      .wb-seg-count { font-size: 10px; padding: 0 5px; border-radius: 999px; background: var(--wb-sunken); color: var(--wb-faint); }
      .wb-seg-item.on .wb-seg-count { background: var(--wb-accent-soft); color: var(--wb-accent); }

      .wb-check-row { display: flex; align-items: center; gap: 8px; font-size: 12.5px; cursor: pointer; }
      .wb-check-row input { width: 14px; height: 14px; accent-color: var(--wb-accent); cursor: pointer; }
      .wb-check-row .wb-hint { font-size: 11.5px; }
      .wb-test-box {
        display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
        padding: 8px 10px; border-radius: 8px; font-size: 12px;
        border: 1px solid var(--wb-line); background: var(--wb-sunken);
      }
      .wb-test-box.ok { color: var(--wb-ok); border-color: color-mix(in srgb, var(--wb-ok) 35%, transparent); background: color-mix(in srgb, var(--wb-ok) 7%, transparent); }
      .wb-test-box.bad { color: var(--wb-danger); border-color: color-mix(in srgb, var(--wb-danger) 35%, transparent); background: color-mix(in srgb, var(--wb-danger) 7%, transparent); }
      .wb-test-box .wb-hint { margin-left: auto; }

      .wb-res-form { display: flex; flex-direction: column; gap: 9px; padding: 11px; border: 1px dashed var(--wb-line-strong); border-radius: 10px; background: var(--wb-sunken); }
      /* AI 识别框：资源清单顶部的入口，和手动添加区分开又保持同一套输入观感。 */
      .wb-ai-box {
        display: flex; flex-direction: column; gap: 7px; padding: 10px 11px;
        border: 1px solid color-mix(in srgb, var(--wb-accent) 28%, var(--wb-line));
        border-radius: 10px;
        background: color-mix(in srgb, var(--wb-accent) 4%, var(--wb-surface));
      }
      .wb-ai-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; color: var(--wb-accent); }
      .wb-ai-title { font-size: 12.5px; font-weight: 600; }
      .wb-ai-head .wb-hint { margin-left: auto; font-size: 11px; }
      .wb-ai-text { min-height: 64px; font-size: 12px; }
      .wb-ai-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .wb-ai-actions .wb-hint { font-size: 11px; margin-right: auto; }
      .wb-btn-ai {
        color: var(--wb-accent);
        border-color: color-mix(in srgb, var(--wb-accent) 42%, transparent);
        background: var(--wb-accent-soft);
      }
      .wb-btn-ai:hover:not(:disabled) { border-color: var(--wb-accent); background: color-mix(in srgb, var(--wb-accent) 18%, transparent); }
      .wb-res-group { display: flex; flex-direction: column; gap: 5px; }
      .wb-res-group-head { display: flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--wb-faint); }
      .wb-res-group-head .wb-hint { margin-left: auto; font-weight: 400; }
      .wb-res {
        display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; gap: 9px; align-items: start;
        padding: 8px 10px; border: 1px solid var(--wb-line); border-radius: 9px; background: var(--wb-raised);
      }
      .wb-res:hover { border-color: var(--wb-line-strong); }
      .wb-res-icon { display: inline-flex; padding-top: 1px; color: var(--wb-accent); }
      .wb-res-body { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
      .wb-res-name { font-size: 12.5px; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .wb-res-meta { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 11px; color: var(--wb-faint); }
      .wb-res-addr { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      /* 系统地址可点：长得还是那段等宽地址，hover 才露出「能点」的意思。 */
      .wb-res-addr-link {
        display: inline-flex; align-items: center; gap: 3px; max-width: 100%;
        border: 0; background: transparent; padding: 0; cursor: pointer;
        font: inherit; font-size: inherit; color: var(--wb-faint);
        text-align: left;
      }
      .wb-res-addr-link:hover { color: var(--wb-accent); }
      /* 常驻虚线：不抢视线，但一眼能看出这段地址是能点的。 */
      .wb-res-addr-text {
        min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        text-decoration: underline dotted;
        text-underline-offset: 2px;
        text-decoration-color: color-mix(in srgb, var(--wb-faint) 55%, transparent);
      }
      .wb-res-addr-link:hover .wb-res-addr-text { text-decoration: underline; }
      .wb-res-account { display: inline-flex; align-items: center; gap: 3px; }
      .wb-res-secret { display: inline-flex; align-items: center; gap: 1px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      .wb-res-secret .masked { letter-spacing: 1px; }
      .wb-res-note { margin: 1px 0 0; font-size: 11px; color: var(--wb-faint); }
      .wb-icon-btn.tiny { width: 20px; height: 20px; }

      .wb-footer { display: flex; align-items: center; gap: 5px; margin-top: 18px; padding-top: 10px; border-top: 1px dashed var(--wb-line); font-size: 11px; color: var(--wb-faint); }

      .wb-toast {
        position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%);
        padding: 7px 14px; border-radius: 999px; font-size: 12px;
        background: var(--wb-ink); color: var(--wb-surface); box-shadow: 0 8px 24px rgba(0,0,0,.24);
        z-index: 70; max-width: 80vw;
      }
      .wb-toast.warn { background: var(--wb-warn); color: #fff; }
      .wb-toast.error { background: var(--wb-danger); color: #fff; }

      @media (max-width: 760px) {
        .wb-head { padding: 14px 14px 10px; }
        .wb-tabs { padding: 0 14px; }
        .wb-body { padding: 12px 14px 24px; }
        .wb-stats { padding: 0 10px 8px; }
        .wb-banner { margin: 0 14px 8px; }
        .wb-tools { width: 100%; margin-left: 0; padding-bottom: 8px; }
        .wb-search { flex: 1 1 auto; }
        .wb-search-input { width: 100%; }
        .wb-projects { grid-template-columns: minmax(0, 1fr); }
        .wb-list { grid-template-columns: minmax(0, 1fr); }
        .wb-pfilter { align-items: flex-start; }
        .wb-pfilter-label { padding-top: 4px; }
        .wb-hours-body { gap: 6px; }
        .wb-hours-cell { padding: 6px 7px; gap: 4px; }
        .wb-hours-cell b { font-size: 14px; }
        .wb-hours-cell em { font-size: 10.5px; }
        .wb-select-wide { max-width: none; }
        .wb-composer-row .wb-btn { margin-left: 0; width: 100%; justify-content: center; }
        /* 窄屏上下摞起来：轮动卡不做侧栏，改成一条横条，别占掉半屏。 */
        .wb-top { grid-template-columns: minmax(0, 1fr); }
        .wb-spot { padding: 7px 9px 8px; }
        .wb-spot-row { height: 26px; }
        .wb-seg-block .wb-seg-item { font-size: 11px; padding: 5px 4px; gap: 3px; }
        .wb-var-row { grid-template-columns: minmax(0, 1fr); gap: 2px; }
        .wb-var-sample { display: none; }
        .wb-report-preview { max-height: 40vh; font-size: 11.5px; }
      }
    `

    return {
      inject: ['slots'],
      apply(ctx) {
        const style = document.createElement('style')
        style.textContent = css
        document.head.appendChild(style)
        ctx.effect(() => () => style.remove())
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'workbench',
          order: 41,
          label: () => '工作台',
        }, props => h(SidebarIcon, props)))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'workbench',
        }, () => h(Panel)))
      },
    }
  },
})
