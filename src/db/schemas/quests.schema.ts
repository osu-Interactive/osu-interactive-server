import { pgTable, serial, text, integer, jsonb, timestamp } from 'drizzle-orm/pg-core'
import { mapsetsBeatmaps, questCategories } from './schema'
import type { QuestRequirements } from '@/modules/quests/quests.types'

export const quests = pgTable('quests', {
    id: serial('id').primaryKey(),

    title: text(),

    beatmapId: integer('beatmap_id')
        .references(() => mapsetsBeatmaps.id, { onDelete: 'cascade' })
        .notNull(),

    categoryId: integer('category_id')
        .references(() => questCategories.id, {
            onDelete: 'restrict',
        })
        .notNull(),

    requirements: jsonb('requirements').$type<QuestRequirements>().notNull(),

    expiresAt: timestamp({ withTimezone: true }).notNull(),

    createdAt: timestamp('created_at').defaultNow().notNull(),
})
