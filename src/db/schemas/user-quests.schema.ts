import { pgTable, serial, integer, timestamp } from 'drizzle-orm/pg-core'
import { users, quests } from './schema'

export const userQuests = pgTable('user_quests', {
    id: serial('id').primaryKey(),

    userId: integer('userId')
        .references(() => users.id, { onDelete: 'cascade' })
        .notNull(),

    questId: integer('questId')
        .references(() => quests.id, { onDelete: 'cascade' })
        .notNull(),

    createdAt: timestamp('created_at').defaultNow().notNull(),
})
