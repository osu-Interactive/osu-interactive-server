import client from '@/infrastructure/osu-api/osu-api-app-client'
import { mapScores } from '@/modules/quests/private/quests-generation/user-scores-mapper'
import type { OsuRecentScores } from '@/shared/types/api-responses/user-recent-scores.types'
import  QuestsRepository from '@/modules/quests/quests.repository'

class QuestCompletionService {
    constructor(private readonly questsRepository: QuestsRepository) {}

    async evaluateQuestsCompletion(userOsuId: number, questId: number) {
        const userScores = await this.getUserRecentScores(userOsuId, 50)
        console.log(userScores)
        console.log(userScores.length)
        return userScores
    }

    private async getUserRecentScores(userOsuId: number, amount: number) {
        const res = await client.get<OsuRecentScores>(
            `/users/${userOsuId}/scores/recent?include_fails=1&limit=${amount}`,
        )
        return mapScores(res.data)
    }

    // fakeQuestCompletion(questId: number) {
    //     this.questsRepository.
    // }
}

export default QuestCompletionService
