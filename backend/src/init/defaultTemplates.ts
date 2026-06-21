/**
 * 启动时初始化：6 个内置短剧模板
 */
import { eq } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { now } from '../utils/response.js'

const TEMPLATES = [
  {
    code: 'urban_romance',
    name: '都市情感',
    icon: '💑',
    description: '都市男女的爱情故事，温馨浪漫',
    genre: 'romance',
    style: 'realistic',
    suggested_episodes: 5,
    script_prompt: '一部发生在现代都市的爱情短剧，男女主角从相识到相爱的过程，充满误会与和解。',
    tags: '["情感", "都市", "现代"]',
    sort_order: 10,
  },
  {
    code: 'xianxia',
    name: '古风仙侠',
    icon: '⚔️',
    description: '仙侠修真世界，剑指天涯',
    genre: 'fantasy',
    style: 'cinematic',
    suggested_episodes: 6,
    script_prompt: '一部古风仙侠短剧，少年修士下山历练，历经爱恨情仇，最终得道成仙。',
    tags: '["仙侠", "古风", "修真"]',
    sort_order: 20,
  },
  {
    code: 'campus',
    name: '校园青春',
    icon: '🎓',
    description: '青涩校园回忆，青春洋溢',
    genre: 'youth',
    style: 'anime',
    suggested_episodes: 4,
    script_prompt: '一部校园青春短剧，高中生在高考、友情、爱情中的成长故事。',
    tags: '["校园", "青春", "成长"]',
    sort_order: 30,
  },
  {
    code: 'suspense',
    name: '商战悬疑',
    icon: '💼',
    description: '商场如战场，步步为营',
    genre: 'thriller',
    style: 'cinematic',
    suggested_episodes: 5,
    script_prompt: '一部商战悬疑短剧，主角在商海中揭露阴谋、对抗反派。',
    tags: '["商战", "悬疑", "博弈"]',
    sort_order: 40,
  },
  {
    code: 'scifi',
    name: '科幻未来',
    icon: '🚀',
    description: '未来世界，霓虹赛博',
    genre: 'scifi',
    style: 'cinematic',
    suggested_episodes: 5,
    script_prompt: '一部科幻短剧，2087 年的赛博城市，主角在霓虹灯下的冒险。',
    tags: '["科幻", "未来", "赛博"]',
    sort_order: 50,
  },
  {
    code: 'family',
    name: '家庭伦理',
    icon: '🏠',
    description: '家是最温暖的港湾',
    genre: 'drama',
    style: 'realistic',
    suggested_episodes: 4,
    script_prompt: '一部家庭伦理短剧，三代同堂的家庭在春节前夕的温情故事。',
    tags: '["家庭", "温情", "现实"]',
    sort_order: 60,
  },
]

export function initDramaTemplates() {
  for (const t of TEMPLATES) {
    const [existing] = db.select().from(schema.dramaTemplates)
      .where(eq(schema.dramaTemplates.code, t.code)).all()
    if (!existing) {
      db.insert(schema.dramaTemplates).values({
        ...t,
        isActive: true,
        createdAt: now(),
      } as any).run()
    }
  }
  console.log(`✅ 短剧模板已就绪 (${TEMPLATES.length} 个)`)
}
