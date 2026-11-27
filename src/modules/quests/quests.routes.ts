import { FastifyInstance } from 'fastify'
import QuestCompletionService from '@/modules/quests/quest-completion.service'
import QuestsApplication from '@/modules/quests/quests.application'
import { authMiddleware } from '@/middlewares/auth.middleware'
import { z } from 'zod'

import { ZodTypeProvider } from '@fastify/type-provider-zod'

const getUserQuestsBodySchema = z.object({
    categoryCode: z.number().int(),
})

export const evaluateQuestParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
})

export default async function questsRoutes(app: FastifyInstance) {
    const questCompletionService = new QuestCompletionService(app.modules.quests.repository)

    app.withTypeProvider<ZodTypeProvider>().post(
        '/',
        {
            preHandler: authMiddleware,

            schema: {
                body: getUserQuestsBodySchema,
            },
        },
        async (req) => {
            const { categoryCode } = req.body

            const questsApplication = new QuestsApplication(app)

            return questsApplication.getUserQuests(req.user.id, categoryCode)
        },
    )

    app.get('/categories', { preHandler: authMiddleware }, async () => {
        return app.modules.quests.repository.getQuestsCategories()
    })

    app.withTypeProvider<ZodTypeProvider>().post(
        '/:id/evaluate',
        {
            preHandler: authMiddleware,
            schema: {
                params: evaluateQuestParamsSchema,
            },
        },
        async (req) => {
            const questId = req.params.id

            const user = await app.modules.user.repository.getById(req.user.id)

            if (!user) {
                throw new Error('User not found')
            }

            await questCompletionService.evaluateQuestsCompletion(user.osuId, questId)
        },
    )
}
