import { sql, eq, and, gte, notInArray, inArray, getTableColumns } from 'drizzle-orm'
import {
    questCategories,
    beatmapSkillsets,
    userQuests,
    mapsetsBeatmaps,
    quests,
} from '@/db/schemas/schema'

import type { DBExecutor } from '@/shared/types/db.types'
import type { QuestCategory } from '@/config/seeds/quests-categories-seed'
import type { Skillset } from '@/config/seeds/skillsets-seed'

class QuestsRepository {
    constructor(private readonly db: DBExecutor) {}

    getQuestById(questId: number) {
        return this.db.select().from(userQuests).where(eq(userQuests.id, questId))
    }

    setQuestsCategories(categories: readonly QuestCategory[]) {
        return this.db
            .insert(questCategories)
            .values([...categories])
            .onConflictDoUpdate({
                target: questCategories.code,
                set: {
                    name: sql.raw(`excluded.name`),
                    minPP: sql.raw(`excluded.min_pp`),
                    maxPP: sql.raw(`excluded.max_pp`),
                },
            })
    }

    getQuestsCategories() {
        return this.db.select().from(questCategories)
    }

    getRandomBeatmapSkillsets(limit: number) {
        return this.db.select().from(beatmapSkillsets).orderBy(sql.raw(`random()`)).limit(limit)
    }

    async getBeatmapsByDominatedSkillsets(
        skillsets: Skillset[],
        maxQuestsPP: number,
        skillsetDifficultyRange: [min: number, max: number],
        minCombo: number,
        excludeBeatmapsIds: number[],
    ) {
        const [min, max] = skillsetDifficultyRange

        if (skillsets.length === 0) {
            throw new Error('Skillsets array has no items')
        }

        if (skillsets.length > 15) {
            throw new Error('Skillsets array has too many items')
        }

        const excludedIds = new Set(excludeBeatmapsIds)

        const results = []

        for (const skillset of skillsets) {
            const [result] = await this.db
                .select({
                    skillset: sql<Skillset>`${skillset}`,
                    beatmapSkillsets,
                })
                .from(beatmapSkillsets)
                .innerJoin(mapsetsBeatmaps, eq(mapsetsBeatmaps.id, beatmapSkillsets.beatmapId))
                .where(
                    and(
                        eq(beatmapSkillsets.dominantSkillset, skillset),
                        sql`${beatmapSkillsets[skillset]} BETWEEN ${min} AND ${max}`,
                        gte(beatmapSkillsets.maxQuestPP, maxQuestsPP),
                        sql`${mapsetsBeatmaps.combo} >= ${minCombo}`,
                        eq(mapsetsBeatmaps.mode, 'osu'),
                        notInArray(mapsetsBeatmaps.id, [...excludedIds]),
                    ),
                )
                .orderBy(sql`random()`)
                .limit(1)

            if (result) {
                results.push(result.beatmapSkillsets)
                excludedIds.add(result.beatmapSkillsets.beatmapId)
            } else {
                results.push(undefined)
            }
        }

        return results
    }

    createQuests(beatmapsIds: number[], categoryId: number, expiresAt: Date) {
        let values = []

        for (const beatmapId of beatmapsIds) {
            values.push({
                beatmapId,
                title: 'placeholder',
                categoryId: categoryId,
                expiresAt,
            })
        }

        return this.db.insert(quests).values(values).returning()
    }

    assignQuestsToUser(userId: number, questsIds: number[]) {
        const values = questsIds.map((questId) => ({
            userId,
            questId,
        }))

        return this.db.insert(userQuests).values(values).returning()
    }

    deleteAllUserQuests(userId: number, categoryId: number) {
        return this.db
            .delete(userQuests)
            .where(
                and(
                    eq(userQuests.userId, userId),
                    inArray(
                        userQuests.questId,
                        this.db
                            .select({ id: quests.id })
                            .from(quests)
                            .where(eq(quests.categoryId, categoryId)),
                    ),
                ),
            )
    }

    async getQuestCategoryByCode(code: number) {
        const category = await this.db.query.questCategories.findFirst({
            where: eq(questCategories.code, code),
        })

        if (!category) {
            throw new Error(`Quest category "${code}" not found`)
        }

        return category
    }

    getUserQuests(userId: number, categoryId: number) {
        return this.db
            .select({
                ...getTableColumns(quests),
            })
            .from(quests)
            .innerJoin(userQuests, eq(quests.id, userQuests.questId))
            .where(and(eq(userQuests.userId, userId), eq(quests.categoryId, categoryId)))
    }
}

export default QuestsRepository
