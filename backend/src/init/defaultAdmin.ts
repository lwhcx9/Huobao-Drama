/**
 * 启动时初始化：确保默认管理员账户存在
 */
import { eq } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { hashPassword } from '../utils/auth.js'
import { now } from '../utils/response.js'

const DEFAULT_ADMIN = {
  username: 'admin',
  password: '123',
  displayName: '管理员',
  role: 'admin' as const,
}

export function initDefaultAdmin() {
  const [existing] = db.select().from(schema.users)
    .where(eq(schema.users.username, DEFAULT_ADMIN.username)).all()

  if (!existing) {
    const ts = now()
    db.insert(schema.users).values({
      username: DEFAULT_ADMIN.username,
      passwordHash: hashPassword(DEFAULT_ADMIN.password),
      displayName: DEFAULT_ADMIN.displayName,
      role: DEFAULT_ADMIN.role,
      isActive: true,
      createdAt: ts,
      updatedAt: ts,
    }).run()
    console.log(`✅ 默认管理员已创建: ${DEFAULT_ADMIN.username} / ${DEFAULT_ADMIN.password}`)
  } else {
    console.log(`ℹ️ 管理员账户已存在: ${DEFAULT_ADMIN.username}`)
  }
}
